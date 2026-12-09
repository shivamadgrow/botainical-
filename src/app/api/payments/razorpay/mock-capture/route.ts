import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { AuthorizationError, requireUser } from "@/lib/auth/guards";
import {
  computeRazorpaySignature,
  confirmRazorpayPayment,
  isRazorpayConfigured,
} from "@/lib/services/payment.service";

/**
 * Development-only Razorpay sandbox capture endpoint.
 * Strictly disabled in production and whenever live Razorpay credentials are set.
 */
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production" || isRazorpayConfigured()) {
    return NextResponse.json(
      { error: "Mock payment capture is disabled in this environment." },
      { status: 403 }
    );
  }

  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = z
      .object({
        orderId: z.string().min(1),
        razorpayOrderId: z.string().min(1),
      })
      .safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
    }

    const db = await ensureDbReady();
    const order = await db.order.findUnique({
      where: { id: parsed.data.orderId },
      select: { userId: true },
    });
    if (!order || order.userId !== user.id) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const mockPaymentId = `pay_mock_${crypto.randomBytes(6).toString("hex")}`;
    const signature = computeRazorpaySignature(
      parsed.data.razorpayOrderId,
      mockPaymentId
    );

    const result = await confirmRazorpayPayment(db, {
      orderId: parsed.data.orderId,
      razorpayOrderId: parsed.data.razorpayOrderId,
      razorpayPaymentId: mockPaymentId,
      razorpaySignature: signature,
      actorUserId: user.id,
      rawPayload: { mode: "dev-mock-sandbox", mockPaymentId },
    });

    return NextResponse.json({
      ok: true,
      orderId: result.order.id,
      orderNumber: result.order.orderNumber,
      status: result.order.status,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Mock capture failed." },
      { status: 400 }
    );
  }
}
