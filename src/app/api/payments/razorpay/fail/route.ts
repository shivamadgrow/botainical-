import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { AuthorizationError, requireUser } from "@/lib/auth/guards";
import { failOrderPayment } from "@/lib/services/payment.service";

const failSchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().optional(),
  reason: z.string().max(250).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = failSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400 });
    }

    const db = await ensureDbReady();
    const order = await db.order.findUnique({
      where: { id: parsed.data.orderId },
      select: { userId: true },
    });
    if (!order || order.userId !== user.id) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const res = await failOrderPayment(db, {
      orderId: parsed.data.orderId,
      razorpayOrderId: parsed.data.razorpayOrderId,
      reason: parsed.data.reason ?? "Customer cancelled payment",
      actorUserId: user.id,
    });

    return NextResponse.json({
      ok: true,
      status: res.order.status,
      paymentStatus: res.order.paymentStatus,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not record failure." },
      { status: 400 }
    );
  }
}
