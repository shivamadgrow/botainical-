import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { AuthorizationError, requireAdmin } from "@/lib/auth/guards";
import { recordAuditLog } from "@/lib/services/audit.service";
import { fromPaise, toPaise } from "@/lib/utils/money";

const inventoryUpdateSchema = z.object({
  inventoryId: z.string().optional(),
  variantId: z.string().min(1),
  availableQty: z.coerce.number().int().min(0).max(50000),
  sellingPrice: z.coerce.number().min(1).max(200000),
  isActive: z.boolean().default(true),
  note: z.string().max(200).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = inventoryUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid inventory update." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const priceStr = fromPaise(toPaise(parsed.data.sellingPrice));

    const updated = await db.$transaction(async (tx) => {
      const existing = parsed.data.inventoryId
        ? await tx.inventory.findUnique({ where: { id: parsed.data.inventoryId } })
        : await tx.inventory.findFirst({
            where: {
              variantId: parsed.data.variantId,
              sourceType: "OWN",
              partnerId: null,
            },
          });

      if (existing) {
        if (parsed.data.availableQty < existing.reservedQty) {
          throw new Error(
            `Cannot set stock below reserved qty (${existing.reservedQty}).`
          );
        }
        const delta = parsed.data.availableQty - existing.availableQty;
        const row = await tx.inventory.update({
          where: { id: existing.id },
          data: {
            availableQty: parsed.data.availableQty,
            sellingPrice: priceStr,
            isActive: parsed.data.isActive,
          },
        });
        if (delta !== 0) {
          await tx.inventoryMovement.create({
            data: {
              inventoryId: existing.id,
              deltaAvailable: delta,
              deltaReserved: 0,
              reason: delta > 0 ? "RESTOCK" : "MANUAL_ADJUSTMENT",
              actorUserId: admin.id,
              note: parsed.data.note || "Updated by admin",
            },
          });
        }
        await recordAuditLog(
          {
            actorUserId: admin.id,
            actorRole: admin.roleCode,
            action: "ADMIN_UPDATE_INVENTORY",
            entityType: "Inventory",
            entityId: row.id,
            beforeData: {
              availableQty: existing.availableQty,
              sellingPrice: existing.sellingPrice.toString(),
              isActive: existing.isActive,
            },
            afterData: {
              availableQty: row.availableQty,
              sellingPrice: row.sellingPrice.toString(),
              isActive: row.isActive,
            },
          },
          tx
        );
        return row;
      }

      const created = await tx.inventory.create({
        data: {
          variantId: parsed.data.variantId,
          sourceType: "OWN",
          partnerId: null,
          availableQty: parsed.data.availableQty,
          reservedQty: 0,
          sellingPrice: priceStr,
          isActive: parsed.data.isActive,
        },
      });
      await tx.inventoryMovement.create({
        data: {
          inventoryId: created.id,
          deltaAvailable: parsed.data.availableQty,
          deltaReserved: 0,
          reason: "RESTOCK",
          actorUserId: admin.id,
          note: parsed.data.note || "Created OWN nursery inventory",
        },
      });
      return created;
    });

    return NextResponse.json({ inventory: updated });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Inventory update failed." },
      { status: 400 }
    );
  }
}
