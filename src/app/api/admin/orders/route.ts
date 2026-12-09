import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { AuthorizationError, requireAdmin } from "@/lib/auth/guards";
import {
  adminCancelAndRefundOrder,
  adminUpdateOwnFulfilmentStatus,
} from "@/lib/services/order.service";

const orderPatchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("UPDATE_FULFILMENT"),
    fulfilmentId: z.string().min(1),
    nextStatus: z.enum([
      "ACCEPTED",
      "PREPARING",
      "READY_FOR_DISPATCH",
      "DISPATCHED",
      "DELIVERED",
    ]),
    note: z.string().max(250).optional(),
  }),
  z.object({
    action: z.literal("CANCEL_AND_REFUND"),
    orderId: z.string().min(1),
    reason: z.string().trim().min(3).max(300),
    refundAmountRupees: z.string().optional(),
  }),
]);

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = orderPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid order action." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    if (parsed.data.action === "UPDATE_FULFILMENT") {
      const updated = await adminUpdateOwnFulfilmentStatus(db, {
        fulfilmentId: parsed.data.fulfilmentId,
        adminUserId: admin.id,
        nextStatus: parsed.data.nextStatus,
        note: parsed.data.note,
      });
      return NextResponse.json({ fulfilment: updated });
    }

    const res = await adminCancelAndRefundOrder(db, {
      orderId: parsed.data.orderId,
      adminUserId: admin.id,
      reason: parsed.data.reason,
      refundAmountRupees: parsed.data.refundAmountRupees,
    });
    return NextResponse.json({
      order: res.updatedOrder,
      refund: res.refundCreated,
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Order action failed." },
      { status: 400 }
    );
  }
}
