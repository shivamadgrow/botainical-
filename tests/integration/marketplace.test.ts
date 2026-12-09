import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { createTestPrismaClient } from "@/lib/db/test-db";
import { seedDatabase } from "../../prisma/seed";
import { checkPincodeServiceability } from "@/lib/services/pincode.service";
import { planOrderAllocation } from "@/lib/services/allocation.service";
import { createCheckoutOrder } from "@/lib/services/checkout.service";
import {
  computeRazorpaySignature,
  confirmRazorpayPayment,
  failOrderPayment,
  processRazorpayWebhook,
} from "@/lib/services/payment.service";
import {
  adminCancelAndRefundOrder,
  updatePartnerFulfilmentStatus,
} from "@/lib/services/order.service";
import { createPartnerSettlement } from "@/lib/services/commission.service";
import crypto from "node:crypto";

describe("Marketplace End-to-End Business Logic (PostgreSQL / PGlite)", () => {
  let db: PrismaClient;
  let cleanup: () => Promise<void>;

  beforeAll(async () => {
    const setup = await createTestPrismaClient();
    db = setup.prisma;
    cleanup = setup.cleanup;
    await seedDatabase(db);
  });

  afterAll(async () => {
    await cleanup();
  });

  it("verifies serviceable vs unserviceable Delhi NCR pincodes accurately", async () => {
    const saket = await checkPincodeServiceability(db, "110017");
    expect(saket.serviceable).toBe(true);
    expect(saket.fulfilmentSourceHint).toBe("OWN");

    const noida = await checkPincodeServiceability(db, "201301");
    expect(noida.serviceable).toBe(true);
    expect(noida.fulfilmentSourceHint).toBe("PARTNER");
    expect(noida.codEnabled).toBe(false);

    const unavailable = await checkPincodeServiceability(db, "400001");
    expect(unavailable.serviceable).toBe(false);
    expect(unavailable.message).toMatch(/unavailable/i);
  });

  it("prioritizes OWN nursery inventory when eligible and falls back to PARTNER for unavailable items or partner zones", async () => {
    const monsteraVar = await db.productVariant.findUniqueOrThrow({
      where: { sku: "VAN-MON-M" },
    });
    const bougVar = await db.productVariant.findUniqueOrThrow({
      where: { sku: "VAN-BGN-8" },
    });

    // 1. South Delhi (110017) with Monstera -> 100% OWN nursery
    const ownPlan = await planOrderAllocation(db, "110017", [
      { variantId: monsteraVar.id, quantity: 1 },
    ]);
    expect(ownPlan.ok).toBe(true);
    expect(ownPlan.groups).toHaveLength(1);
    expect(ownPlan.groups[0].sourceType).toBe("OWN");
    expect(ownPlan.isMixedSource).toBe(false);

    // 2. South Delhi (110017) with Monstera (OWN) + Bougainvillea (OWN=0 -> Partner fallback) => Mixed-Source order!
    const mixedPlan = await planOrderAllocation(db, "110017", [
      { variantId: monsteraVar.id, quantity: 1 },
      { variantId: bougVar.id, quantity: 1 },
    ]);
    expect(mixedPlan.ok).toBe(true);
    expect(mixedPlan.isMixedSource).toBe(true);
    expect(mixedPlan.groups.map((g) => g.sourceType).sort()).toEqual([
      "OWN",
      "PARTNER",
    ]);

    // 3. Noida (201301) -> Partner-only zone
    const noidaPlan = await planOrderAllocation(db, "201301", [
      { variantId: monsteraVar.id, quantity: 1 },
    ]);
    expect(noidaPlan.ok).toBe(true);
    expect(noidaPlan.groups[0].sourceType).toBe("PARTNER");
  });

  it("prevents two simultaneous buyers from overselling the final stock unit", async () => {
    const customer1 = await db.user.findUniqueOrThrow({
      where: { email: "ananya.demo@example.com" },
    });
    const customer2 = await db.user.findUniqueOrThrow({
      where: { email: "rohan.demo@example.com" },
    });
    const jadeVar = await db.productVariant.findUniqueOrThrow({
      where: { sku: "VAN-JAD-4" },
    });

    // Set OWN stock = 1 and disable partner stock for this variant to test last-unit contention
    await db.inventory.updateMany({
      where: { variantId: jadeVar.id, sourceType: "PARTNER" },
      data: { availableQty: 0, reservedQty: 0 },
    });
    await db.inventory.updateMany({
      where: { variantId: jadeVar.id, sourceType: "OWN" },
      data: { availableQty: 1, reservedQty: 0 },
    });

    const [res1, res2] = await Promise.allSettled([
      createCheckoutOrder(db, {
        userId: customer1.id,
        shipping: {
          recipientName: "Ananya",
          phone: "9811112233",
          line1: "Saket",
          city: "New Delhi",
          state: "Delhi",
          pincode: "110017",
        },
        items: [{ variantId: jadeVar.id, quantity: 1 }],
        paymentMethod: "RAZORPAY",
      }),
      createCheckoutOrder(db, {
        userId: customer2.id,
        shipping: {
          recipientName: "Rohan",
          phone: "9811114455",
          line1: "Saket",
          city: "New Delhi",
          state: "Delhi",
          pincode: "110017",
        },
        items: [{ variantId: jadeVar.id, quantity: 1 }],
        paymentMethod: "RAZORPAY",
      }),
    ]);

    const fulfilledCount = [res1, res2].filter(
      (r) => r.status === "fulfilled"
    ).length;
    expect(fulfilledCount).toBe(1);

    const ownInv = await db.inventory.findFirstOrThrow({
      where: { variantId: jadeVar.id, sourceType: "OWN" },
    });
    expect(ownInv.availableQty).toBe(1);
    expect(ownInv.reservedQty).toBe(1);
  });

  it("rejects invalid payment signatures, releases stock on payment failure, and keeps webhooks idempotent", async () => {
    const customer = await db.user.findUniqueOrThrow({
      where: { email: "ananya.demo@example.com" },
    });
    const snakeVar = await db.productVariant.findUniqueOrThrow({
      where: { sku: "VAN-SNK-S" },
    });

    const beforeInv = await db.inventory.findFirstOrThrow({
      where: { variantId: snakeVar.id, sourceType: "OWN" },
    });

    // 1. Checkout & fail payment -> stock must return to beforeInv levels
    const failedCheckout = await createCheckoutOrder(db, {
      userId: customer.id,
      shipping: {
        recipientName: "Ananya",
        phone: "9811112233",
        line1: "Saket",
        city: "New Delhi",
        state: "Delhi",
        pincode: "110017",
      },
      items: [{ variantId: snakeVar.id, quantity: 2 }],
      paymentMethod: "RAZORPAY",
    });

    await expect(
      confirmRazorpayPayment(db, {
        orderId: failedCheckout.order.id,
        razorpayOrderId: failedCheckout.razorpay!.providerOrderId,
        razorpayPaymentId: "pay_tampered_123",
        razorpaySignature: "invalid_signature",
      })
    ).rejects.toThrow(/Invalid Razorpay payment signature/);

    await failOrderPayment(db, {
      orderId: failedCheckout.order.id,
      razorpayOrderId: failedCheckout.razorpay!.providerOrderId,
      reason: "Bank declined",
    });

    const afterFailInv = await db.inventory.findFirstOrThrow({
      where: { id: beforeInv.id },
    });
    expect(afterFailInv.availableQty).toBe(beforeInv.availableQty);
    expect(afterFailInv.reservedQty).toBe(beforeInv.reservedQty);

    // 2. Valid checkout + duplicate webhook delivery -> stock deducted ONCE only
    const validCheckout = await createCheckoutOrder(db, {
      userId: customer.id,
      shipping: {
        recipientName: "Ananya",
        phone: "9811112233",
        line1: "Saket",
        city: "New Delhi",
        state: "Delhi",
        pincode: "110017",
      },
      items: [{ variantId: snakeVar.id, quantity: 2 }],
      paymentMethod: "RAZORPAY",
    });

    const providerOrderId = validCheckout.razorpay!.providerOrderId;
    const providerPaymentId = "pay_valid_999";
    const sig = computeRazorpaySignature(providerOrderId, providerPaymentId);

    const confirm1 = await confirmRazorpayPayment(db, {
      orderId: validCheckout.order.id,
      razorpayOrderId: providerOrderId,
      razorpayPaymentId: providerPaymentId,
      razorpaySignature: sig,
    });
    expect(confirm1.alreadyProcessed).toBe(false);

    const webhookBody = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: { id: providerPaymentId, order_id: providerOrderId },
        },
      },
    });
    const webhookSig = crypto
      .createHmac("sha256", "dev_mock_webhook_secret")
      .update(webhookBody)
      .digest("hex");

    const whRes = await processRazorpayWebhook(db, webhookBody, webhookSig);
    expect(whRes.deduplicated).toBe(true);

    const afterCaptureInv = await db.inventory.findFirstOrThrow({
      where: { id: beforeInv.id },
    });
    expect(afterCaptureInv.availableQty).toBe(beforeInv.availableQty - 2);
    expect(afterCaptureInv.reservedQty).toBe(0);
  });

  it("records accurate partner commissions, settlements, and refund reversals", async () => {
    const admin = await db.user.findUniqueOrThrow({
      where: { email: "admin@vanaurancr.in" },
    });
    const customer = await db.user.findUniqueOrThrow({
      where: { email: "rohan.demo@example.com" },
    });
    const partner = await db.partner.findFirstOrThrow({
      where: { email: "yamuna.botanicals@demo.in" },
    });
    const monsteraVar = await db.productVariant.findUniqueOrThrow({
      where: { sku: "VAN-MON-M" },
    });

    // Order in Noida (201301) routes to Yamuna Botanicals (Partner)
    const checkout = await createCheckoutOrder(db, {
      userId: customer.id,
      shipping: {
        recipientName: "Rohan",
        phone: "9811114455",
        line1: "Sector 18",
        city: "Noida",
        state: "Uttar Pradesh",
        pincode: "201301",
      },
      items: [{ variantId: monsteraVar.id, quantity: 2 }],
      paymentMethod: "RAZORPAY",
    });

    const providerOrderId = checkout.razorpay!.providerOrderId;
    const sig = computeRazorpaySignature(providerOrderId, "pay_noida_1");
    await confirmRazorpayPayment(db, {
      orderId: checkout.order.id,
      razorpayOrderId: providerOrderId,
      razorpayPaymentId: "pay_noida_1",
      razorpaySignature: sig,
    });

    const fulfilment = checkout.fulfilments[0];
    expect(fulfilment.partnerId).toBe(partner.id);

    // Progress fulfilment through partner workflow -> DELIVERED
    for (const stage of [
      "ACCEPTED",
      "PREPARING",
      "READY_FOR_DISPATCH",
      "DISPATCHED",
      "DELIVERED",
    ] as const) {
      await updatePartnerFulfilmentStatus(db, {
        fulfilmentId: fulfilment.id,
        partnerId: partner.id,
        actorUserId: partner.userId,
        nextStatus: stage,
      });
    }

    const commission = await db.partnerCommission.findUniqueOrThrow({
      where: { fulfilmentId: fulfilment.id },
    });
    // 2 x ₹649 = ₹1298 gross; 15% commission = ₹194.70; net = ₹1103.30
    expect(commission.grossAmount.toString()).toBe("1298");
    expect(commission.commissionAmount.toString()).toBe("194.7");
    expect(commission.netPayable.toString()).toBe("1103.3");

    const settlement = await createPartnerSettlement(db, {
      partnerId: partner.id,
      adminUserId: admin.id,
      utrNumber: "UTR20261208001",
      markPaid: true,
    });
    expect(settlement.status).toBe("PAID");
    expect(settlement.netPayable.toString()).toBe("1103.3");

    // Verify admin cancellation & refund updates order/refund/inventory cleanly on another order
    const cancelOrder = await createCheckoutOrder(db, {
      userId: customer.id,
      shipping: {
        recipientName: "Rohan",
        phone: "9811114455",
        line1: "Sector 18",
        city: "Noida",
        state: "Uttar Pradesh",
        pincode: "201301",
      },
      items: [{ variantId: monsteraVar.id, quantity: 1 }],
      paymentMethod: "RAZORPAY",
    });
    const cancelSig = computeRazorpaySignature(
      cancelOrder.razorpay!.providerOrderId,
      "pay_cancel_1"
    );
    await confirmRazorpayPayment(db, {
      orderId: cancelOrder.order.id,
      razorpayOrderId: cancelOrder.razorpay!.providerOrderId,
      razorpayPaymentId: "pay_cancel_1",
      razorpaySignature: cancelSig,
    });

    const refundOutcome = await adminCancelAndRefundOrder(db, {
      orderId: cancelOrder.order.id,
      adminUserId: admin.id,
      reason: "Customer requested cancellation before dispatch",
    });
    expect(refundOutcome.updatedOrder.status).toBe("REFUNDED");
    expect(refundOutcome.refundCreated?.status).toBe("PROCESSED");
  });
});
