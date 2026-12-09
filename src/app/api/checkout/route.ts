import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { requireUser, AuthorizationError } from "@/lib/auth/guards";
import { createCheckoutOrder } from "@/lib/services/checkout.service";
import { checkRateLimit } from "@/lib/security/rate-limit";

const checkoutSchema = z.object({
  addressId: z.string().optional(),
  shipping: z.object({
    recipientName: z.string().trim().min(2, "Recipient name is required."),
    phone: z
      .string()
      .trim()
      .regex(/^(\+91)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
    line1: z.string().trim().min(4, "Address line 1 is required."),
    line2: z.string().trim().optional(),
    landmark: z.string().trim().optional(),
    city: z.string().trim().min(2, "City is required."),
    state: z.string().trim().min(2, "State is required."),
    pincode: z.string().trim().regex(/^\d{6}$/, "Valid 6-digit pincode required."),
  }),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
  paymentMethod: z.enum(["RAZORPAY", "COD"]),
  couponCode: z.string().optional().nullable(),
  notes: z.string().max(400).optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const rl = checkRateLimit(`checkout:${user.id}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many checkout requests. Please wait a moment." },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid checkout details." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const result = await createCheckoutOrder(db, {
      userId: user.id,
      addressId: parsed.data.addressId,
      shipping: parsed.data.shipping,
      items: parsed.data.items,
      paymentMethod: parsed.data.paymentMethod,
      couponCode: parsed.data.couponCode,
      notes: parsed.data.notes,
    });

    return NextResponse.json(
      {
        orderId: result.order.id,
        orderNumber: result.order.orderNumber,
        status: result.order.status,
        paymentMethod: result.order.paymentMethod,
        totalAmount: result.order.totalAmount.toString(),
        isMixedSource: result.isMixedSource,
        razorpay: result.razorpay,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message =
      err instanceof Error ? err.message : "Could not complete checkout.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
