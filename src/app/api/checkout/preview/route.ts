import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { planOrderAllocation } from "@/lib/services/allocation.service";
import { computePercentOfPaise, fromPaiseNumber, toPaise } from "@/lib/utils/money";

const previewSchema = z.object({
  pincode: z.string().regex(/^\d{6}$/, "Enter a valid 6-digit pincode."),
  couponCode: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = previewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid checkout preview input." },
      { status: 400 }
    );
  }

  const db = await ensureDbReady();
  const plan = await planOrderAllocation(
    db,
    parsed.data.pincode,
    parsed.data.items
  );

  let discountPaise = 0;
  let couponError: string | null = null;
  let appliedCoupon: string | null = null;

  if (plan.ok && parsed.data.couponCode?.trim()) {
    const code = parsed.data.couponCode.trim().toUpperCase();
    const coupon = await db.coupon.findFirst({
      where: { code, isActive: true },
    });
    const now = new Date();
    if (!coupon) {
      couponError = `Coupon "${code}" is invalid or inactive.`;
    } else if (coupon.startsAt && coupon.startsAt > now) {
      couponError = `Coupon "${code}" is not active yet.`;
    } else if (coupon.endsAt && coupon.endsAt < now) {
      couponError = `Coupon "${code}" has expired.`;
    } else if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      couponError = `Coupon "${code}" has reached its usage limit.`;
    } else if (plan.subtotalPaise < toPaise(coupon.minOrderAmount)) {
      couponError = `Minimum order ₹${coupon.minOrderAmount.toString()} required for "${code}".`;
    } else {
      if (coupon.discountType === "PERCENTAGE") {
        discountPaise = computePercentOfPaise(plan.subtotalPaise, coupon.discountValue);
        if (coupon.maxDiscountAmount) {
          discountPaise = Math.min(discountPaise, toPaise(coupon.maxDiscountAmount));
        }
      } else {
        discountPaise = Math.min(plan.subtotalPaise, toPaise(coupon.discountValue));
      }
      appliedCoupon = coupon.code;
    }
  }

  const totalPaise = Math.max(0, plan.subtotalPaise + plan.deliveryFeePaise - discountPaise);

  return NextResponse.json({
    ok: plan.ok,
    pincode: plan.pincode,
    codEnabled: plan.codEnabled,
    isMixedSource: plan.isMixedSource,
    message: plan.message,
    unavailableItems: plan.unavailableItems,
    groups: plan.groups.map((g) => ({
      sourceType: g.sourceType,
      sourceLabel: g.sourceLabel,
      estimatedDays: g.estimatedDays,
      deliveryFee: fromPaiseNumber(g.deliveryFeePaise),
      subtotal: fromPaiseNumber(g.subtotalPaise),
      items: g.items.map((i) => ({
        variantId: i.variantId,
        productName: i.productName,
        variantName: i.variantName,
        quantity: i.quantity,
        unitPrice: fromPaiseNumber(i.unitPricePaise),
        lineTotal: fromPaiseNumber(i.lineTotalPaise),
      })),
    })),
    subtotal: fromPaiseNumber(plan.subtotalPaise),
    deliveryFee: fromPaiseNumber(plan.deliveryFeePaise),
    discountAmount: fromPaiseNumber(discountPaise),
    totalAmount: fromPaiseNumber(totalPaise),
    appliedCoupon,
    couponError,
  });
}
