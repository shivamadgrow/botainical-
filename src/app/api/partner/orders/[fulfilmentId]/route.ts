import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import {
  AuthorizationError,
  requireApprovedPartner,
} from "@/lib/auth/guards";
import { updatePartnerFulfilmentStatus } from "@/lib/services/order.service";

const statusSchema = z.object({
  nextStatus: z.enum([
    "ACCEPTED",
    "REJECTED",
    "PREPARING",
    "READY_FOR_DISPATCH",
    "DISPATCHED",
    "DELIVERED",
  ]),
  note: z.string().max(250).optional(),
  proofUrl: z.string().max(300).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ fulfilmentId: string }> }
) {
  try {
    const { user, partnerId } = await requireApprovedPartner();
    const { fulfilmentId } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = statusSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid status update." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const updated = await updatePartnerFulfilmentStatus(db, {
      fulfilmentId,
      partnerId,
      actorUserId: user.id,
      nextStatus: parsed.data.nextStatus,
      note: parsed.data.note,
      proofUrl: parsed.data.proofUrl,
    });

    return NextResponse.json({ fulfilment: updated });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Order update failed." },
      { status: 400 }
    );
  }
}
