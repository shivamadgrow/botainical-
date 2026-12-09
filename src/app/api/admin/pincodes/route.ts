import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { AuthorizationError, requireAdmin } from "@/lib/auth/guards";
import { recordAuditLog } from "@/lib/services/audit.service";
import { fromPaise, toPaise } from "@/lib/utils/money";

const pincodeCreateSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/),
  areaName: z.string().trim().min(2),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2).default("Delhi"),
  zoneId: z.string().min(1),
  isActive: z.boolean().default(true),
  codEnabled: z.boolean().default(true),
});

const pincodeToggleSchema = z.object({
  type: z.enum(["PINCODE", "ZONE"]),
  id: z.string().min(1),
  isActive: z.boolean().optional(),
  codEnabled: z.boolean().optional(),
  ownNurserySupported: z.boolean().optional(),
  baseDeliveryFee: z.coerce.number().min(0).max(1000).optional(),
  freeDeliveryAbove: z.coerce.number().min(0).max(10000).optional(),
  estimatedDays: z.coerce.number().int().min(1).max(10).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = pincodeCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid pincode payload." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const pin = await db.pincode.upsert({
      where: { code: parsed.data.code },
      update: {
        areaName: parsed.data.areaName,
        city: parsed.data.city,
        state: parsed.data.state,
        zoneId: parsed.data.zoneId,
        isActive: parsed.data.isActive,
        codEnabled: parsed.data.codEnabled,
      },
      create: parsed.data,
    });

    await recordAuditLog({
      actorUserId: admin.id,
      actorRole: admin.roleCode,
      action: "ADMIN_UPSERT_PINCODE",
      entityType: "Pincode",
      entityId: pin.id,
      afterData: pin,
    });

    return NextResponse.json({ pincode: pin }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to save pincode." }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = pincodeToggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update." }, { status: 400 });
    }

    const db = await ensureDbReady();
    if (parsed.data.type === "PINCODE") {
      const updated = await db.pincode.update({
        where: { id: parsed.data.id },
        data: {
          ...(parsed.data.isActive !== undefined
            ? { isActive: parsed.data.isActive }
            : {}),
          ...(parsed.data.codEnabled !== undefined
            ? { codEnabled: parsed.data.codEnabled }
            : {}),
        },
      });
      await recordAuditLog({
        actorUserId: admin.id,
        actorRole: admin.roleCode,
        action: "ADMIN_UPDATE_PINCODE",
        entityType: "Pincode",
        entityId: updated.id,
        afterData: updated,
      });
      return NextResponse.json({ pincode: updated });
    }

    const updatedZone = await db.deliveryZone.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.isActive !== undefined
          ? { isActive: parsed.data.isActive }
          : {}),
        ...(parsed.data.codEnabled !== undefined
          ? { codEnabled: parsed.data.codEnabled }
          : {}),
        ...(parsed.data.ownNurserySupported !== undefined
          ? { ownNurserySupported: parsed.data.ownNurserySupported }
          : {}),
        ...(parsed.data.baseDeliveryFee !== undefined
          ? { baseDeliveryFee: fromPaise(toPaise(parsed.data.baseDeliveryFee)) }
          : {}),
        ...(parsed.data.freeDeliveryAbove !== undefined
          ? { freeDeliveryAbove: fromPaise(toPaise(parsed.data.freeDeliveryAbove)) }
          : {}),
        ...(parsed.data.estimatedDays !== undefined
          ? { estimatedDays: parsed.data.estimatedDays }
          : {}),
      },
    });

    await recordAuditLog({
      actorUserId: admin.id,
      actorRole: admin.roleCode,
      action: "ADMIN_UPDATE_DELIVERY_ZONE",
      entityType: "DeliveryZone",
      entityId: updatedZone.id,
      afterData: updatedZone,
    });

    return NextResponse.json({ zone: updatedZone });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Update failed." }, { status: 400 });
  }
}
