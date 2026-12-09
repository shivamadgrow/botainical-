import crypto from "node:crypto";
import Razorpay from "razorpay";
import { PrismaClient } from "@prisma/client";
import { toPaise } from "@/lib/utils/money";
import {
  commitReservedInventoryTx,
  releaseReservationTx,
} from "./inventory.service";
import { notificationService } from "./notification.service";

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() &&
      process.env.RAZORPAY_KEY_SECRET?.trim()
  );
}

function getRazorpaySecret(): string {
  return (
    process.env.RAZORPAY_KEY_SECRET?.trim() || "dev_mock_razorpay_secret"
  );
}

export function computeRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  secret = getRazorpaySecret()
): string {
  return crypto
    .createHmac("sha256", secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");
}

export function verifyRazorpaySignature(args: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  secret?: string;
}): boolean {
  const expected = computeRazorpaySignature(
    args.razorpayOrderId,
    args.razorpayPaymentId,
    args.secret ?? getRazorpaySecret()
  );
  const sigBuf = Buffer.from(args.razorpaySignature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string,
  webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ||
    "dev_mock_webhook_secret"
): boolean {
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");
  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export async function createProviderPaymentOrder(args: {
  orderNumber: string;
  amountRupees: string;
}): Promise<{
  providerOrderId: string;
  keyId: string;
  amountPaise: number;
  currency: "INR";
  isMockMode: boolean;
}> {
  const amountPaise = toPaise(args.amountRupees);
  if (isRazorpayConfigured()) {
    const client = new Razorpay({
      key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!.trim(),
      key_secret: process.env.RAZORPAY_KEY_SECRET!.trim(),
    });
    const created = await client.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: args.orderNumber,
    });
    return {
      providerOrderId: created.id,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!.trim(),
      amountPaise,
      currency: "INR",
      isMockMode: false,
    };
  }

  return {
    providerOrderId: `order_mock_${crypto.randomBytes(8).toString("hex")}`,
    keyId: "rzp_test_mock_mode",
    amountPaise,
    currency: "INR",
    isMockMode: true,
  };
}

/**
 * Verifies Razorpay signature on the server, commits reserved stock atomically,
 * marks Order/Payment paid, and moves Fulfilments to active workflow stages.
 * Fully idempotent against duplicate browser callbacks or webhooks.
 */
export async function confirmRazorpayPayment(
  db: PrismaClient,
  args: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    actorUserId?: string | null;
    skipSignatureCheck?: boolean;
    rawPayload?: unknown;
  }
) {
  if (!args.skipSignatureCheck) {
    const valid = verifyRazorpaySignature({
      razorpayOrderId: args.razorpayOrderId,
      razorpayPaymentId: args.razorpayPaymentId,
      razorpaySignature: args.razorpaySignature,
    });
    if (!valid) {
      throw new Error("Invalid Razorpay payment signature.");
    }
  }

  const outcome = await db.$transaction(async (tx) => {
    const payment = await tx.payment.findFirst({
      where: {
        orderId: args.orderId,
        providerOrderId: args.razorpayOrderId,
      },
      include: {
        order: {
          include: {
            user: { include: { profile: true } },
            fulfilments: {
              include: {
                items: true,
                partner: { select: { userId: true, email: true, mobile: true, responseSlaMinutes: true } },
              },
            },
          },
        },
      },
    });

    if (!payment) {
      throw new Error("Matching payment order record not found.");
    }

    // Idempotency guard: if already captured, do not double-deduct stock or duplicate events
    if (payment.status === "CAPTURED") {
      return { alreadyProcessed: true, order: payment.order };
    }

    if (payment.order.status === "CANCELLED" || payment.order.status === "PAYMENT_FAILED") {
      throw new Error("Order is no longer active for payment capture.");
    }

    // Commit reserved inventory for every fulfilment item
    for (const f of payment.order.fulfilments) {
      for (const item of f.items) {
        await commitReservedInventoryTx(tx, {
          inventoryId: item.inventoryId,
          quantity: item.quantity,
          orderId: payment.order.id,
          actorUserId: args.actorUserId ?? payment.order.userId,
        });
      }

      const nextStatus =
        f.sourceType === "PARTNER"
          ? "PENDING_PARTNER_ACCEPTANCE"
          : "ACCEPTED";
      const responseDeadline =
        f.sourceType === "PARTNER"
          ? new Date(
              Date.now() + (f.partner?.responseSlaMinutes ?? 120) * 60_000
            )
          : null;

      await tx.fulfilment.update({
        where: { id: f.id },
        data: {
          status: nextStatus,
          responseDeadline,
          acceptedAt: f.sourceType === "OWN" ? new Date() : null,
        },
      });
    }

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "CAPTURED",
        providerPaymentId: args.razorpayPaymentId,
        providerSignature: args.razorpaySignature,
        idempotencyKey: args.razorpayPaymentId,
        capturedAt: new Date(),
        rawPayload: (args.rawPayload ?? {}) as object,
      },
    });

    const updatedOrder = await tx.order.update({
      where: { id: payment.order.id },
      data: {
        paymentStatus: "PAID",
        status: "CONFIRMED",
        reservationExpiresAt: null,
      },
    });

    await tx.orderEvent.create({
      data: {
        orderId: payment.order.id,
        actorUserId: args.actorUserId ?? payment.order.userId,
        eventType: "PAYMENT_CAPTURED",
        fromStatus: payment.order.status,
        toStatus: "CONFIRMED",
        message: `Payment ${args.razorpayPaymentId} verified and order confirmed.`,
      },
    });

    // Clear user's persistent cart after payment succeeds
    await tx.cartItem.deleteMany({
      where: { cart: { userId: payment.order.userId } },
    });

    return {
      alreadyProcessed: false,
      order: updatedOrder,
      customer: payment.order.user,
      fulfilments: payment.order.fulfilments,
    };
  });

  if (!outcome.alreadyProcessed && "customer" in outcome && outcome.customer) {
    await notificationService.sendPaymentStatus({
      userId: outcome.customer.id,
      email: outcome.customer.email,
      phone: outcome.customer.profile?.phone,
      orderNumber: outcome.order.orderNumber,
      succeeded: true,
      amount: outcome.order.totalAmount.toString(),
    });

    for (const f of outcome.fulfilments) {
      if (f.sourceType === "PARTNER" && f.partner) {
        await notificationService.sendNewPartnerOrder({
          partnerUserId: f.partner.userId,
          email: f.partner.email,
          phone: f.partner.mobile,
          fulfilmentCode: f.fulfilmentCode,
          pincode: outcome.order.pincode,
        });
      }
    }
  }

  return outcome;
}

/**
 * Handles failed payments cleanly: marks Order & Payment FAILED and releases
 * all reserved stock back to available pool. Idempotent.
 */
export async function failOrderPayment(
  db: PrismaClient,
  args: {
    orderId: string;
    razorpayOrderId?: string;
    reason: string;
    actorUserId?: string | null;
  }
) {
  const outcome = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: args.orderId },
      include: {
        user: { include: { profile: true } },
        payments: true,
        fulfilments: { include: { items: true } },
      },
    });
    if (!order) throw new Error("Order not found.");

    if (order.paymentStatus === "PAID") {
      return { alreadyPaid: true, alreadyFailed: false, order };
    }
    if (order.status === "PAYMENT_FAILED" || order.status === "CANCELLED") {
      return { alreadyPaid: false, alreadyFailed: true, order };
    }

    for (const f of order.fulfilments) {
      for (const item of f.items) {
        await releaseReservationTx(tx, {
          inventoryId: item.inventoryId,
          quantity: item.quantity,
          orderId: order.id,
          actorUserId: args.actorUserId ?? order.userId,
          reason: "RELEASE",
          note: `Payment failed: ${args.reason}`,
        });
      }
      await tx.fulfilment.update({
        where: { id: f.id },
        data: { status: "CANCELLED" },
      });
    }

    await tx.payment.updateMany({
      where: {
        orderId: order.id,
        ...(args.razorpayOrderId
          ? { providerOrderId: args.razorpayOrderId }
          : {}),
      },
      data: { status: "FAILED" },
    });

    const updatedOrder = await tx.order.update({
      where: { id: order.id },
      data: {
        status: "PAYMENT_FAILED",
        paymentStatus: "FAILED",
        reservationExpiresAt: null,
      },
    });

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        actorUserId: args.actorUserId ?? order.userId,
        eventType: "PAYMENT_FAILED",
        fromStatus: order.status,
        toStatus: "PAYMENT_FAILED",
        message: `Payment failed (${args.reason}). Reserved stock released.`,
      },
    });

    return { alreadyPaid: false, alreadyFailed: false, order: updatedOrder, customer: order.user };
  });

  if (!outcome.alreadyPaid && !outcome.alreadyFailed && "customer" in outcome && outcome.customer) {
    await notificationService.sendPaymentStatus({
      userId: outcome.customer.id,
      email: outcome.customer.email,
      phone: outcome.customer.profile?.phone,
      orderNumber: outcome.order.orderNumber,
      succeeded: false,
      amount: outcome.order.totalAmount.toString(),
    });
  }

  return outcome;
}

export async function processRazorpayWebhook(
  db: PrismaClient,
  rawBody: string,
  signature: string
): Promise<{ ok: boolean; event?: string; deduplicated?: boolean }> {
  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    throw new Error("Invalid Razorpay webhook signature.");
  }

  const payload = JSON.parse(rawBody) as {
    event: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          error_description?: string;
        };
      };
    };
  };

  const eventName = payload.event;
  const entity = payload.payload?.payment?.entity;
  const providerOrderId = entity?.order_id;
  const providerPaymentId = entity?.id;

  if (!providerOrderId) {
    return { ok: true, event: eventName };
  }

  const payment = await db.payment.findUnique({
    where: { providerOrderId },
  });
  if (!payment) {
    return { ok: true, event: eventName };
  }

  if (eventName === "payment.captured" && providerPaymentId) {
    const res = await confirmRazorpayPayment(db, {
      orderId: payment.orderId,
      razorpayOrderId: providerOrderId,
      razorpayPaymentId: providerPaymentId,
      razorpaySignature: signature,
      skipSignatureCheck: true,
      rawPayload: payload,
    });
    return { ok: true, event: eventName, deduplicated: res.alreadyProcessed };
  }

  if (eventName === "payment.failed") {
    const res = await failOrderPayment(db, {
      orderId: payment.orderId,
      razorpayOrderId: providerOrderId,
      reason: entity?.error_description || "Webhook payment.failed",
    });
    return { ok: true, event: eventName, deduplicated: res.alreadyFailed };
  }

  return { ok: true, event: eventName };
}
