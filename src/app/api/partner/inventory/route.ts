import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import {
  AuthorizationError,
  requireApprovedPartner,
} from "@/lib/auth/guards";
import { fromPaise, toPaise } from "@/lib/utils/money";

const upsertInventorySchema = z.object({
  variantId: z.string().min(1),
  availableQty: z.coerce.number().int().min(0).max(10000),
  sellingPrice: z.coerce.number().min(1).max(100000),
  isActive: z.boolean().optional(),
  note: z.string().max(200).optional(),
});

export async function GET() {
  try {
    const { partnerId } = await requireApprovedPartner();
    const db = await ensureDbReady();
    const rows = await db.inventory.findMany({
      where: { sourceType: "PARTNER", partnerId },
      include: {
        variant: { include: { product: { include: { category: true } } } },
      },
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json({ inventories: rows });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load inventory." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { user, partnerId } = await requireApprovedPartner();
    const body = await req.json().catch(() => null);
    const parsed = upsertInventorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid inventory payload." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const priceStr = fromPaise(toPaise(parsed.data.sellingPrice));

    const updated = await db.$transaction(async (tx) => {
      const existing = await tx.inventory.findFirst({
        where: {
          variantId: parsed.data.variantId,
          sourceType: "PARTNER",
          partnerId,
        },
      });

      if (existing) {
        if (parsed.data.availableQty < existing.reservedQty) {
          throw new Error(
            `Available quantity cannot be less than reserved quantity (${existing.reservedQty}).`
          );
        }
        const delta = parsed.data.availableQty - existing.availableQty;
        const row = await tx.inventory.update({
          where: { id: existing.id },
          data: {
            availableQty: parsed.data.availableQty,
            sellingPrice: priceStr,
            isActive: parsed.data.isActive ?? existing.isActive,
          },
        });
        if (delta !== 0) {
          await tx.inventoryMovement.create({
            data: {
              inventoryId: existing.id,
              deltaAvailable: delta,
              deltaReserved: 0,
              reason: delta > 0 ? "RESTOCK" : "MANUAL_ADJUSTMENT",
              actorUserId: user.id,
              note: parsed.data.note || "Updated by partner nursery",
            },
          });
        }
        return row;
      }

      const created = await tx.inventory.create({
        data: {
          variantId: parsed.data.variantId,
          sourceType: "PARTNER",
          partnerId,
          availableQty: parsed.data.availableQty,
          reservedQty: 0,
          sellingPrice: priceStr,
          isActive: parsed.data.isActive ?? true,
        },
      });
      await tx.inventoryMovement.create({
        data: {
          inventoryId: created.id,
          deltaAvailable: parsed.data.availableQty,
          deltaReserved: 0,
          reason: "RESTOCK",
          actorUserId: user.id,
          note: "Added by partner nursery",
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
      { error: err instanceof Error ? err.message : "Failed to save inventory." },
      { status: 400 }
    );
  }
}
