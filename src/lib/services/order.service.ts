import { FulfilmentStatus, PrismaClient } from "@prisma/client";
import { recordPartnerCommissionForFulfilmentTx } from "./commission.service";
import { restoreStockOnRefundTx } from "./inventory.service";
import { recordAuditLog } from "./audit.service";
import { notificationService } from "./notification.service";
import { toPaise, fromPaise } from "@/lib/utils/money";

const ALLOWED_PARTNER_TRANSITIONS: Record<string, FulfilmentStatus[]> = {
  PENDING_PARTNER_ACCEPTANCE: ["ACCEPTED", "REJECTED"],
  ACCEPTED: ["PREPARING", "READY_FOR_DISPATCH"],
  PREPARING: ["READY_FOR_DISPATCH"],
  READY_FOR_DISPATCH: ["DISPATCHED"],
  DISPATCHED: ["DELIVERED"],
};

export async function updatePartnerFulfilmentStatus(
  db: PrismaClient,
  args: {
    fulfilmentId: string;
    partnerId: string;
    actorUserId: string;
    nextStatus: FulfilmentStatus;
    proofUrl?: string;
    note?: string;
  }
) {
  const result = await db.$transaction(async (tx) => {
    const fulfilment = await tx.fulfilment.findUnique({
      where: { id: args.fulfilmentId },
      include: {
        order: { include: { user: { include: { profile: true } } } },
        items: true,
      },
    });

    if (!fulfilment) throw new Error("Fulfilment not found.");
    if (fulfilment.partnerId !== args.partnerId) {
      throw new Error("Access denied: fulfilment belongs to another partner.");
    }

    const allowed = ALLOWED_PARTNER_TRANSITIONS[fulfilment.status] ?? [];
    if (!allowed.includes(args.nextStatus)) {
      throw new Error(
        `Invalid status transition from ${fulfilment.status} to ${args.nextStatus}.`
      );
    }

    const now = new Date();
    const updated = await tx.fulfilment.update({
      where: { id: fulfilment.id },
      data: {
        status: args.nextStatus,
        acceptedAt: args.nextStatus === "ACCEPTED" ? now : fulfilment.acceptedAt,
        dispatchedAt:
          args.nextStatus === "DISPATCHED" ? now : fulfilment.dispatchedAt,
        deliveredAt:
          args.nextStatus === "DELIVERED" ? now : fulfilment.deliveredAt,
        dispatchProofUrl:
          args.nextStatus === "DISPATCHED" && args.proofUrl
            ? args.proofUrl
            : fulfilment.dispatchProofUrl,
        deliveryProofUrl:
          args.nextStatus === "DELIVERED" && args.proofUrl
            ? args.proofUrl
            : fulfilment.deliveryProofUrl,
        trackingNote: args.note ?? fulfilment.trackingNote,
        rejectedReason:
          args.nextStatus === "REJECTED" ? args.note ?? "Rejected by partner" : fulfilment.rejectedReason,
      },
    });

    if (args.nextStatus === "DELIVERED") {
      await recordPartnerCommissionForFulfilmentTx(tx, fulfilment.id);
    }

    if (args.nextStatus === "REJECTED") {
      for (const item of fulfilment.items) {
        await restoreStockOnRefundTx(tx, {
          inventoryId: item.inventoryId,
          quantity: item.quantity,
          orderId: fulfilment.orderId,
          actorUserId: args.actorUserId,
        });
      }
      await tx.order.update({
        where: { id: fulfilment.orderId },
        data: { status: "PARTIALLY_ALLOCATED" },
      });
    }

    // Recompute parent Order aggregate status
    const siblings = await tx.fulfilment.findMany({
      where: { orderId: fulfilment.orderId },
    });
    if (siblings.every((s) => s.status === "DELIVERED")) {
      await tx.order.update({
        where: { id: fulfilment.orderId },
        data: { status: "DELIVERED", paymentStatus: "PAID" },
      });
    } else if (siblings.some((s) => s.status === "DISPATCHED")) {
      await tx.order.update({
        where: { id: fulfilment.orderId },
        data: { status: "OUT_FOR_DELIVERY" },
      });
    } else if (
      siblings.some((s) =>
        ["ACCEPTED", "PREPARING", "READY_FOR_DISPATCH"].includes(s.status)
      )
    ) {
      await tx.order.update({
        where: { id: fulfilment.orderId },
        data: { status: "IN_FULFILMENT" },
      });
    }

    await tx.orderEvent.create({
      data: {
        orderId: fulfilment.orderId,
        fulfilmentId: fulfilment.id,
        actorUserId: args.actorUserId,
        eventType: "FULFILMENT_STATUS_UPDATED",
        fromStatus: fulfilment.status,
        toStatus: args.nextStatus,
        message: `Partner updated ${fulfilment.fulfilmentCode} to ${args.nextStatus}${
          args.note ? ` (${args.note})` : ""
        }.`,
      },
    });

    return { updated, order: fulfilment.order };
  });

  if (
    args.nextStatus === "ACCEPTED" ||
    args.nextStatus === "DISPATCHED" ||
    args.nextStatus === "DELIVERED"
  ) {
    await notificationService.sendFulfilmentUpdate({
      userId: result.order.user.id,
      email: result.order.user.email,
      phone: result.order.user.profile?.phone,
      orderNumber: result.order.orderNumber,
      fulfilmentCode: result.updated.fulfilmentCode,
      stage: args.nextStatus,
    });
  }

  return result.updated;
}

export async function adminUpdateOwnFulfilmentStatus(
  db: PrismaClient,
  args: {
    fulfilmentId: string;
    adminUserId: string;
    nextStatus: FulfilmentStatus;
    note?: string;
  }
) {
  return db.$transaction(async (tx) => {
    const f = await tx.fulfilment.findUnique({ where: { id: args.fulfilmentId } });
    if (!f) throw new Error("Fulfilment not found.");
    const now = new Date();
    const updated = await tx.fulfilment.update({
      where: { id: f.id },
      data: {
        status: args.nextStatus,
        dispatchedAt: args.nextStatus === "DISPATCHED" ? now : f.dispatchedAt,
        deliveredAt: args.nextStatus === "DELIVERED" ? now : f.deliveredAt,
        trackingNote: args.note ?? f.trackingNote,
      },
    });

    if (args.nextStatus === "DELIVERED" && f.sourceType === "PARTNER") {
      await recordPartnerCommissionForFulfilmentTx(tx, f.id);
    }

    const siblings = await tx.fulfilment.findMany({
      where: { orderId: f.orderId },
    });
    if (siblings.every((s) => s.status === "DELIVERED")) {
      await tx.order.update({
        where: { id: f.orderId },
        data: { status: "DELIVERED", paymentStatus: "PAID" },
      });
    } else if (siblings.some((s) => s.status === "DISPATCHED")) {
      await tx.order.update({
        where: { id: f.orderId },
        data: { status: "OUT_FOR_DELIVERY" },
      });
    }

    await tx.orderEvent.create({
      data: {
        orderId: f.orderId,
        fulfilmentId: f.id,
        actorUserId: args.adminUserId,
        eventType: "ADMIN_FULFILMENT_UPDATED",
        fromStatus: f.status,
        toStatus: args.nextStatus,
        message: `Admin updated ${f.fulfilmentCode} to ${args.nextStatus}.`,
      },
    });

    await recordAuditLog(
      {
        actorUserId: args.adminUserId,
        actorRole: "ADMIN",
        action: "ADMIN_UPDATE_FULFILMENT",
        entityType: "Fulfilment",
        entityId: f.id,
        beforeData: { status: f.status },
        afterData: { status: args.nextStatus },
      },
      tx
    );

    return updated;
  });
}

export async function adminCancelAndRefundOrder(
  db: PrismaClient,
  args: {
    orderId: string;
    adminUserId: string;
    reason: string;
    refundAmountRupees?: string;
  }
) {
  const outcome = await db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: args.orderId },
      include: {
        user: { include: { profile: true } },
        fulfilments: { include: { items: true } },
        payments: { where: { status: "CAPTURED" } },
      },
    });
    if (!order) throw new Error("Order not found.");
    if (order.status === "CANCELLED" || order.status === "REFUNDED") {
      throw new Error("Order is already cancelled/refunded.");
    }

    for (const f of order.fulfilments) {
      if (f.status !== "CANCELLED" && f.status !== "REJECTED") {
        for (const item of f.items) {
          await restoreStockOnRefundTx(tx, {
            inventoryId: item.inventoryId,
            quantity: item.quantity,
            orderId: order.id,
            actorUserId: args.adminUserId,
          });
        }
        await tx.fulfilment.update({
          where: { id: f.id },
          data: { status: "CANCELLED" },
        });
      }
    }

    await tx.partnerCommission.updateMany({
      where: { orderId: order.id },
      data: { status: "REVERSED" },
    });

    const capturedPayment = order.payments[0];
    let refundCreated = null;
    if (capturedPayment) {
      const refundPaise = args.refundAmountRupees
        ? Math.min(toPaise(args.refundAmountRupees), toPaise(capturedPayment.amount))
        : toPaise(capturedPayment.amount);

      refundCreated = await tx.refund.create({
        data: {
          orderId: order.id,
          paymentId: capturedPayment.id,
          providerRefundId: `rfnd_mock_${Date.now().toString(36)}`,
          amount: fromPaise(refundPaise),
          reason: args.reason,
          status: "PROCESSED",
          processedById: args.adminUserId,
        },
      });

      await tx.payment.update({
        where: { id: capturedPayment.id },
        data: { status: "REFUNDED" },
      });
    }

    const updatedOrder = await tx.order.update({
      where: { id: order.id },
      data: {
        status: refundCreated ? "REFUNDED" : "CANCELLED",
        paymentStatus: refundCreated ? "REFUNDED" : order.paymentStatus,
      },
    });

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        actorUserId: args.adminUserId,
        eventType: "ORDER_CANCELLED_REFUNDED",
        fromStatus: order.status,
        toStatus: updatedOrder.status,
        message: `Order cancelled by admin (${args.reason}).`,
      },
    });

    await recordAuditLog(
      {
        actorUserId: args.adminUserId,
        actorRole: "ADMIN",
        action: "CANCEL_AND_REFUND_ORDER",
        entityType: "Order",
        entityId: order.id,
        beforeData: { status: order.status, paymentStatus: order.paymentStatus },
        afterData: {
          status: updatedOrder.status,
          paymentStatus: updatedOrder.paymentStatus,
          refundAmount: refundCreated?.amount.toString() ?? null,
        },
      },
      tx
    );

    return { updatedOrder, refundCreated, customer: order.user };
  });

  await notificationService.sendCancellationRefund({
    userId: outcome.customer.id,
    email: outcome.customer.email,
    phone: outcome.customer.profile?.phone,
    orderNumber: outcome.updatedOrder.orderNumber,
    reason: args.reason,
    refundAmount: outcome.refundCreated?.amount.toString(),
  });

  return outcome;
}
