import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { AuthorizationError, requireAdmin } from "@/lib/auth/guards";
import { recordAuditLog } from "@/lib/services/audit.service";
import { notificationService } from "@/lib/services/notification.service";

const partnerUpdateSchema = z.object({
  partnerId: z.string().min(1),
  status: z.enum(["APPROVED", "REJECTED", "SUSPENDED", "DEACTIVATED", "PENDING"]),
  rejectionReason: z.string().max(300).optional(),
  priorityScore: z.coerce.number().int().min(1).max(100).optional(),
  commissionOverridePct: z.coerce.number().min(0).max(50).nullable().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = partnerUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid partner update." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const existing = await db.partner.findUnique({
      where: { id: parsed.data.partnerId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Partner not found." }, { status: 404 });
    }

    const updated = await db.$transaction(async (tx) => {
      const p = await tx.partner.update({
        where: { id: existing.id },
        data: {
          status: parsed.data.status,
          rejectionReason:
            parsed.data.status === "REJECTED"
              ? parsed.data.rejectionReason ?? "Application did not meet criteria"
              : null,
          approvedAt:
            parsed.data.status === "APPROVED" ? new Date() : existing.approvedAt,
          approvedById:
            parsed.data.status === "APPROVED" ? admin.id : existing.approvedById,
          priorityScore: parsed.data.priorityScore ?? existing.priorityScore,
          commissionOverridePct:
            parsed.data.commissionOverridePct !== undefined
              ? parsed.data.commissionOverridePct === null
                ? null
                : parsed.data.commissionOverridePct.toFixed(2)
              : existing.commissionOverridePct,
        },
      });

      if (parsed.data.status === "APPROVED") {
        await tx.partnerDocument.updateMany({
          where: { partnerId: p.id },
          data: { verified: true },
        });
      }

      await recordAuditLog(
        {
          actorUserId: admin.id,
          actorRole: admin.roleCode,
          action: "ADMIN_UPDATE_PARTNER_STATUS",
          entityType: "Partner",
          entityId: p.id,
          beforeData: { status: existing.status, priorityScore: existing.priorityScore },
          afterData: { status: p.status, priorityScore: p.priorityScore },
        },
        tx
      );

      return p;
    });

    if (parsed.data.status === "APPROVED" || parsed.data.status === "REJECTED") {
      await notificationService.sendPartnerApplicationDecision({
        userId: updated.userId,
        email: updated.email,
        phone: updated.mobile,
        businessName: updated.businessName,
        approved: parsed.data.status === "APPROVED",
        reason: updated.rejectionReason,
      });
    }

    return NextResponse.json({ partner: updated });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update partner." }, { status: 400 });
  }
}
