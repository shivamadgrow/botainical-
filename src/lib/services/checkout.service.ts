import { PaymentMethod, PrismaClient } from "@prisma/client";
import {
  computePercentOfPaise,
  fromPaise,
  toPaise,
} from "@/lib/utils/money";
import { planOrderAllocation } from "./allocation.service";
import {
  commitReservedInventoryTx,
  reserveInventoryTx,
} from "./inventory.service";
import { createProviderPaymentOrder } from "./payment.service";
import { notificationService } from "./notification.service";

export interface CheckoutShippingInput {
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface CreateCheckoutInput {
  userId: string;
  addressId?: string;
  shipping: CheckoutShippingInput;
  items: Array<{ variantId: string; quantity: number }>;
  paymentMethod: PaymentMethod;
  couponCode?: string | null;
  notes?: string | null;
}

export async function createCheckoutOrder(
  db: PrismaClient,
  input: CreateCheckoutInput
) {
  if (input.items.length === 0) {
    throw new Error("Your cart is empty.");
  }

  // Merge duplicate variantIds safely
  const mergedMap = new Map<string, number>();
  for (const item of input.items) {
    if (item.quantity <= 0) continue;
    mergedMap.set(item.variantId, (mergedMap.get(item.variantId) ?? 0) + item.quantity);
  }
  const normalizedItems = Array.from(mergedMap.entries()).map(
    ([variantId, quantity]) => ({ variantId, quantity })
  );

  // 1. Run allocation engine on server (never trust browser prices or stock)
  const plan = await planOrderAllocation(
    db,
    input.shipping.pincode,
    normalizedItems
  );
  if (!plan.ok) {
    throw new Error(plan.message);
  }

  // 2. Check COD eligibility on server
  const globalSetting = await db.systemSetting.findUnique({
    where: { key: "marketplace_config" },
  });
  const globalCodEnabled =
    (globalSetting?.value as { codEnabledGlobally?: boolean } | null)
      ?.codEnabledGlobally ?? true;

  if (input.paymentMethod === "COD" && (!globalCodEnabled || !plan.codEnabled)) {
    throw new Error(
      `Cash on Delivery is not enabled for pincode ${plan.pincode}. Please choose online Razorpay payment.`
    );
  }

  const holdMinutes = Number(process.env.RESERVATION_HOLD_MINUTES || "15");
  const reservationExpiresAt =
    input.paymentMethod === "RAZORPAY"
      ? new Date(Date.now() + holdMinutes * 60_000)
      : null;

  // 3. Atomic PostgreSQL Transaction: coupon validation, stock reservation, Order & Fulfilments
  const txResult = await db.$transaction(async (tx) => {
    let discountPaise = 0;
    let validatedCoupon: { id: string; code: string } | null = null;

    if (input.couponCode && input.couponCode.trim()) {
      const code = input.couponCode.trim().toUpperCase();
      const coupon = await tx.coupon.findFirst({
        where: { code, isActive: true },
      });
      if (!coupon) {
        throw new Error(`Coupon "${code}" is invalid or inactive.`);
      }
      const now = new Date();
      if (coupon.startsAt && coupon.startsAt > now) {
        throw new Error(`Coupon "${code}" is not active yet.`);
      }
      if (coupon.endsAt && coupon.endsAt < now) {
        throw new Error(`Coupon "${code}" has expired.`);
      }
      if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
        throw new Error(`Coupon "${code}" has reached its redemption limit.`);
      }
      const minOrderPaise = toPaise(coupon.minOrderAmount);
      if (plan.subtotalPaise < minOrderPaise) {
        throw new Error(
          `Coupon "${code}" requires a minimum order of ₹${coupon.minOrderAmount.toString()}.`
        );
      }

      if (coupon.discountType === "PERCENTAGE") {
        discountPaise = computePercentOfPaise(
          plan.subtotalPaise,
          coupon.discountValue
        );
        if (coupon.maxDiscountAmount) {
          discountPaise = Math.min(
            discountPaise,
            toPaise(coupon.maxDiscountAmount)
          );
        }
      } else {
        discountPaise = Math.min(
          plan.subtotalPaise,
          toPaise(coupon.discountValue)
        );
      }

      await tx.coupon.update({
        where: { id: coupon.id },
        data: { usedCount: { increment: 1 } },
      });
      validatedCoupon = { id: coupon.id, code: coupon.code };
    }

    const totalPaise = Math.max(
      0,
      plan.subtotalPaise + plan.deliveryFeePaise - discountPaise
    );

    const orderNumber = `VAN-${new Date().getFullYear()}-${Date.now()
      .toString()
      .slice(-6)}${Math.floor(10 + Math.random() * 89)}`;

    const order = await tx.order.create({
      data: {
        orderNumber,
        userId: input.userId,
        addressId: input.addressId ?? null,
        shippingSnapshot: input.shipping as object,
        pincode: plan.pincode,
        status: input.paymentMethod === "COD" ? "CONFIRMED" : "PENDING_PAYMENT",
        paymentMethod: input.paymentMethod,
        paymentStatus: "PENDING",
        subtotal: fromPaise(plan.subtotalPaise),
        deliveryFee: fromPaise(plan.deliveryFeePaise),
        discountAmount: fromPaise(discountPaise),
        taxAmount: "0.00",
        totalAmount: fromPaise(totalPaise),
        couponCode: validatedCoupon?.code ?? null,
        reservationExpiresAt,
        notes: input.notes ?? null,
      },
    });

    if (validatedCoupon && discountPaise > 0) {
      await tx.couponRedemption.create({
        data: {
          couponId: validatedCoupon.id,
          orderId: order.id,
          userId: input.userId,
          discountAmount: fromPaise(discountPaise),
        },
      });
    }

    const createdFulfilments = [];
    let idx = 1;

    for (const group of plan.groups) {
      const fulfilmentCode = `${orderNumber}-F${idx++}`;
      const fulfilment = await tx.fulfilment.create({
        data: {
          orderId: order.id,
          fulfilmentCode,
          sourceType: group.sourceType,
          partnerId: group.partnerId,
          status:
            input.paymentMethod === "COD"
              ? group.sourceType === "PARTNER"
                ? "PENDING_PARTNER_ACCEPTANCE"
                : "ACCEPTED"
              : "PENDING_ALLOCATION",
          subtotal: fromPaise(group.subtotalPaise),
          deliveryFee: fromPaise(group.deliveryFeePaise),
          allocationMethod: "AUTO",
          acceptedAt:
            input.paymentMethod === "COD" && group.sourceType === "OWN"
              ? new Date()
              : null,
          responseDeadline:
            input.paymentMethod === "COD" && group.sourceType === "PARTNER"
              ? new Date(Date.now() + 120 * 60_000)
              : null,
        },
      });

      for (const item of group.items) {
        const orderItem = await tx.orderItem.create({
          data: {
            orderId: order.id,
            variantId: item.variantId,
            productName: item.productName,
            variantName: item.variantName,
            sku: item.sku,
            quantity: item.quantity,
            unitPrice: fromPaise(item.unitPricePaise),
            lineTotal: fromPaise(item.lineTotalPaise),
          },
        });

        await tx.fulfilmentItem.create({
          data: {
            fulfilmentId: fulfilment.id,
            orderItemId: orderItem.id,
            inventoryId: item.inventoryId,
            variantId: item.variantId,
            quantity: item.quantity,
            unitPrice: fromPaise(item.unitPricePaise),
            lineTotal: fromPaise(item.lineTotalPaise),
          },
        });

        await reserveInventoryTx(tx, {
          inventoryId: item.inventoryId,
          variantId: item.variantId,
          quantity: item.quantity,
          orderId: order.id,
          actorUserId: input.userId,
        });

        if (input.paymentMethod === "COD") {
          await commitReservedInventoryTx(tx, {
            inventoryId: item.inventoryId,
            quantity: item.quantity,
            orderId: order.id,
            actorUserId: input.userId,
          });
        }
      }

      createdFulfilments.push(fulfilment);
    }

    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        actorUserId: input.userId,
        eventType: "ORDER_CREATED",
        toStatus: order.status,
        message: `Order ${order.orderNumber} created (${input.paymentMethod}) across ${plan.groups.length} fulfilment group(s).`,
      },
    });

    if (input.paymentMethod === "COD") {
      await tx.cartItem.deleteMany({
        where: { cart: { userId: input.userId } },
      });
    }

    const user = await tx.user.findUnique({
      where: { id: input.userId },
      include: { profile: true },
    });

    return { order, fulfilments: createdFulfilments, user };
  });

  // 4. Create payment record (Razorpay or COD)
  let razorpayPayload: Awaited<ReturnType<typeof createProviderPaymentOrder>> | null = null;
  if (input.paymentMethod === "RAZORPAY") {
    razorpayPayload = await createProviderPaymentOrder({
      orderNumber: txResult.order.orderNumber,
      amountRupees: txResult.order.totalAmount.toString(),
    });
    await db.payment.create({
      data: {
        orderId: txResult.order.id,
        provider: "RAZORPAY",
        providerOrderId: razorpayPayload.providerOrderId,
        amount: txResult.order.totalAmount,
        currency: "INR",
        status: "CREATED",
      },
    });
  } else {
    await db.payment.create({
      data: {
        orderId: txResult.order.id,
        provider: "COD",
        amount: txResult.order.totalAmount,
        currency: "INR",
        status: "CREATED",
      },
    });
  }

  if (txResult.user) {
    await notificationService.sendOrderPlaced({
      userId: txResult.user.id,
      email: txResult.user.email,
      phone: txResult.user.profile?.phone,
      orderNumber: txResult.order.orderNumber,
      totalAmount: txResult.order.totalAmount.toString(),
    });
  }

  return {
    order: txResult.order,
    fulfilments: txResult.fulfilments,
    isMixedSource: plan.isMixedSource,
    razorpay: razorpayPayload,
  };
}
