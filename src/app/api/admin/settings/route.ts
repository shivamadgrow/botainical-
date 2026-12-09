import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import {
  AuthorizationError,
  requireAdmin,
  requireSuperAdmin,
} from "@/lib/auth/guards";
import { recordAuditLog } from "@/lib/services/audit.service";

const settingsSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("UPDATE_CONFIG"),
    codEnabledGlobally: z.boolean(),
    partnerAllocationMode: z.enum([
      "AUTO_WITH_ADMIN_OVERRIDE",
      "ADMIN_APPROVAL_REQUIRED",
    ]),
    partnerResponseWindowMinutes: z.coerce.number().int().min(15).max(1440),
  }),
  z.object({
    action: z.literal("UPDATE_USER_ROLE"),
    userId: z.string().min(1),
    roleCode: z.enum(["CUSTOMER", "PARTNER", "ADMIN", "SUPER_ADMIN"]),
    isActive: z.boolean(),
  }),
]);

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid settings update." }, { status: 400 });
    }

    const db = await ensureDbReady();
    if (parsed.data.action === "UPDATE_CONFIG") {
      const setting = await db.systemSetting.upsert({
        where: { key: "marketplace_config" },
        update: {
          value: {
            codEnabledGlobally: parsed.data.codEnabledGlobally,
            partnerAllocationMode: parsed.data.partnerAllocationMode,
            partnerResponseWindowMinutes:
              parsed.data.partnerResponseWindowMinutes,
          },
          updatedById: admin.id,
        },
        create: {
          key: "marketplace_config",
          value: {
            codEnabledGlobally: parsed.data.codEnabledGlobally,
            partnerAllocationMode: parsed.data.partnerAllocationMode,
            partnerResponseWindowMinutes:
              parsed.data.partnerResponseWindowMinutes,
          },
          updatedById: admin.id,
        },
      });
      await recordAuditLog({
        actorUserId: admin.id,
        actorRole: admin.roleCode,
        action: "ADMIN_UPDATE_SYSTEM_SETTINGS",
        entityType: "SystemSetting",
        entityId: setting.id,
        afterData: setting.value,
      });
      return NextResponse.json({ setting });
    }

    // Staff role modifications require SUPER_ADMIN
    const superAdmin = await requireSuperAdmin();
    const role = await db.role.findUniqueOrThrow({
      where: { code: parsed.data.roleCode },
    });
    const updatedUser = await db.user.update({
      where: { id: parsed.data.userId },
      data: { roleId: role.id, isActive: parsed.data.isActive },
    });
    await recordAuditLog({
      actorUserId: superAdmin.id,
      actorRole: superAdmin.roleCode,
      action: "SUPER_ADMIN_UPDATE_STAFF_ROLE",
      entityType: "User",
      entityId: updatedUser.id,
      afterData: { roleCode: parsed.data.roleCode, isActive: parsed.data.isActive },
    });

    return NextResponse.json({ user: { id: updatedUser.id, isActive: updatedUser.isActive } });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Settings update failed." },
      { status: 400 }
    );
  }
}
