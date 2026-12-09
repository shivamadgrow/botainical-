import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { AuthorizationError, requireAdmin } from "@/lib/auth/guards";
import { createPartnerSettlement } from "@/lib/services/commission.service";
import { recordAuditLog } from "@/lib/services/audit.service";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_RULE"),
    name: z.string().trim().min(2),
    categoryId: z.string().optional().nullable(),
    partnerId: z.string().optional().nullable(),
    commissionPct: z.coerce.number().min(0).max(50),
    isDefault: z.boolean().default(false),
  }),
  z.object({
    action: z.literal("CREATE_SETTLEMENT"),
    partnerId: z.string().min(1),
    utrNumber: z.string().trim().min(4).optional(),
    markPaid: z.boolean().default(true),
    notes: z.string().max(300).optional(),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    if (parsed.data.action === "CREATE_RULE") {
      if (parsed.data.isDefault) {
        await db.commissionRule.updateMany({
          where: { isDefault: true },
          data: { isDefault: false },
        });
      }
      const rule = await db.commissionRule.create({
        data: {
          name: parsed.data.name,
          categoryId: parsed.data.categoryId || null,
          partnerId: parsed.data.partnerId || null,
          commissionPct: parsed.data.commissionPct.toFixed(2),
          isDefault: parsed.data.isDefault,
          isActive: true,
        },
      });
      await recordAuditLog({
        actorUserId: admin.id,
        actorRole: admin.roleCode,
        action: "ADMIN_CREATE_COMMISSION_RULE",
        entityType: "CommissionRule",
        entityId: rule.id,
        afterData: rule,
      });
      return NextResponse.json({ rule }, { status: 201 });
    }

    const settlement = await createPartnerSettlement(db, {
      partnerId: parsed.data.partnerId,
      adminUserId: admin.id,
      utrNumber: parsed.data.utrNumber,
      markPaid: parsed.data.markPaid,
      notes: parsed.data.notes,
    });
    return NextResponse.json({ settlement }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Operation failed." },
      { status: 400 }
    );
  }
}
