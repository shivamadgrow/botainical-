import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { AuthorizationError, requireAdmin } from "@/lib/auth/guards";
import { recordAuditLog } from "@/lib/services/audit.service";
import { slugify } from "@/lib/utils";
import { fromPaise, toPaise } from "@/lib/utils/money";

const createProductSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(2),
  slug: z.string().trim().optional(),
  botanicalName: z.string().trim().optional(),
  shortDescription: z.string().trim().min(5),
  description: z.string().trim().min(10),
  placement: z.enum(["INDOOR", "OUTDOOR", "BOTH"]).default("INDOOR"),
  sunlight: z
    .enum(["LOW_LIGHT", "INDIRECT_BRIGHT", "PARTIAL_SUN", "FULL_SUN"])
    .default("INDIRECT_BRIGHT"),
  watering: z.enum(["LOW", "MODERATE", "FREQUENT"]).default("MODERATE"),
  maintenance: z.enum(["EASY", "MODERATE", "EXPERT"]).default("EASY"),
  imageUrl: z.string().trim().min(1).default("/images/plant-monstera.jpg"),
  sku: z.string().trim().min(2),
  variantName: z.string().trim().min(2).default("Standard Nursery Pot"),
  mrp: z.coerce.number().min(1),
  sellingPrice: z.coerce.number().min(1),
  initialOwnStock: z.coerce.number().int().min(0).default(10),
});

const patchProductSchema = z.object({
  productId: z.string().min(1),
  isPublished: z.boolean().optional(),
  isBestseller: z.boolean().optional(),
  newSlug: z.string().trim().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product details." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const slug = parsed.data.slug ? slugify(parsed.data.slug) : slugify(parsed.data.name);

    const created = await db.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          categoryId: parsed.data.categoryId,
          name: parsed.data.name,
          slug,
          botanicalName: parsed.data.botanicalName || null,
          shortDescription: parsed.data.shortDescription,
          description: parsed.data.description,
          placement: parsed.data.placement,
          sunlight: parsed.data.sunlight,
          watering: parsed.data.watering,
          maintenance: parsed.data.maintenance,
          isPublished: true,
          careInstructions:
            "Water when top 2 inches of soil feel dry. Keep in appropriate light.",
          replacementPolicy:
            "7-day transit damage replacement on unboxing photos within 24 hours.",
          images: {
            create: [{ url: parsed.data.imageUrl, alt: parsed.data.name, sortOrder: 0 }],
          },
          variants: {
            create: {
              sku: parsed.data.sku.toUpperCase(),
              name: parsed.data.variantName,
              mrp: fromPaise(toPaise(parsed.data.mrp)),
              sellingPrice: fromPaise(toPaise(parsed.data.sellingPrice)),
            },
          },
        },
        include: { variants: true },
      });

      const variant = product.variants[0];
      const inv = await tx.inventory.create({
        data: {
          variantId: variant.id,
          sourceType: "OWN",
          partnerId: null,
          availableQty: parsed.data.initialOwnStock,
          reservedQty: 0,
          sellingPrice: variant.sellingPrice,
          isActive: true,
        },
      });
      await tx.inventoryMovement.create({
        data: {
          inventoryId: inv.id,
          deltaAvailable: parsed.data.initialOwnStock,
          deltaReserved: 0,
          reason: "RESTOCK",
          actorUserId: admin.id,
          note: "Initial product creation stock",
        },
      });

      await recordAuditLog(
        {
          actorUserId: admin.id,
          actorRole: admin.roleCode,
          action: "ADMIN_CREATE_PRODUCT",
          entityType: "Product",
          entityId: product.id,
          afterData: { name: product.name, slug: product.slug, sku: variant.sku },
        },
        tx
      );

      return product;
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create product." },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = patchProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update." }, { status: 400 });
    }

    const db = await ensureDbReady();
    const existing = await db.product.findUnique({
      where: { id: parsed.data.productId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const updated = await db.$transaction(async (tx) => {
      const nextSlug = parsed.data.newSlug ? slugify(parsed.data.newSlug) : undefined;
      if (nextSlug && nextSlug !== existing.slug) {
        await tx.slugRedirect.upsert({
          where: { oldSlug: existing.slug },
          update: { newSlug: nextSlug, entityType: "PRODUCT" },
          create: { oldSlug: existing.slug, newSlug: nextSlug, entityType: "PRODUCT" },
        });
      }

      const prod = await tx.product.update({
        where: { id: existing.id },
        data: {
          ...(parsed.data.isPublished !== undefined
            ? { isPublished: parsed.data.isPublished }
            : {}),
          ...(parsed.data.isBestseller !== undefined
            ? { isBestseller: parsed.data.isBestseller }
            : {}),
          ...(nextSlug ? { slug: nextSlug } : {}),
        },
      });

      await recordAuditLog(
        {
          actorUserId: admin.id,
          actorRole: admin.roleCode,
          action: "ADMIN_UPDATE_PRODUCT",
          entityType: "Product",
          entityId: prod.id,
          beforeData: { isPublished: existing.isPublished, slug: existing.slug },
          afterData: { isPublished: prod.isPublished, slug: prod.slug },
        },
        tx
      );
      return prod;
    });

    return NextResponse.json({ product: updated });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Product update failed." }, { status: 400 });
  }
}
