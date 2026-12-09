import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { AuthorizationError, requireAdmin } from "@/lib/auth/guards";
import { recordAuditLog } from "@/lib/services/audit.service";
import { slugify } from "@/lib/utils";
import { fromPaise, toPaise } from "@/lib/utils/money";

const promoSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CREATE_COUPON"),
    code: z.string().trim().min(3).max(30),
    description: z.string().trim().min(3),
    discountType: z.enum(["PERCENTAGE", "FLAT"]),
    discountValue: z.coerce.number().min(1),
    minOrderAmount: z.coerce.number().min(0).default(0),
    maxDiscountAmount: z.coerce.number().min(0).optional().nullable(),
  }),
  z.object({
    action: z.literal("TOGGLE_COUPON"),
    id: z.string().min(1),
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal("CREATE_BANNER"),
    title: z.string().trim().min(2),
    subtitle: z.string().trim().optional(),
    ctaLabel: z.string().trim().optional(),
    ctaHref: z.string().trim().optional(),
    placement: z.enum(["HERO", "PROMO", "ANNOUNCEMENT"]).default("PROMO"),
  }),
  z.object({
    action: z.literal("CREATE_ARTICLE"),
    title: z.string().trim().min(4),
    excerpt: z.string().trim().min(8),
    category: z.string().trim().min(2),
    content: z.string().trim().min(20),
    imageUrl: z.string().trim().default("/images/lifestyle-balcony.jpg"),
  }),
  z.object({
    action: z.literal("MODERATE_REVIEW"),
    reviewId: z.string().min(1),
    isApproved: z.boolean(),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = promoSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payload." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const d = parsed.data;

    if (d.action === "CREATE_COUPON") {
      const coupon = await db.coupon.create({
        data: {
          code: d.code.toUpperCase(),
          description: d.description,
          discountType: d.discountType,
          discountValue: fromPaise(toPaise(d.discountValue)),
          minOrderAmount: fromPaise(toPaise(d.minOrderAmount)),
          maxDiscountAmount:
            d.maxDiscountAmount != null
              ? fromPaise(toPaise(d.maxDiscountAmount))
              : null,
          isActive: true,
        },
      });
      await recordAuditLog({
        actorUserId: admin.id,
        actorRole: admin.roleCode,
        action: "ADMIN_CREATE_COUPON",
        entityType: "Coupon",
        entityId: coupon.id,
        afterData: coupon,
      });
      return NextResponse.json({ coupon }, { status: 201 });
    }

    if (d.action === "TOGGLE_COUPON") {
      const coupon = await db.coupon.update({
        where: { id: d.id },
        data: { isActive: d.isActive },
      });
      return NextResponse.json({ coupon });
    }

    if (d.action === "CREATE_BANNER") {
      const banner = await db.banner.create({
        data: {
          title: d.title,
          subtitle: d.subtitle || null,
          ctaLabel: d.ctaLabel || null,
          ctaHref: d.ctaHref || null,
          placement: d.placement,
          isActive: true,
        },
      });
      return NextResponse.json({ banner }, { status: 201 });
    }

    if (d.action === "CREATE_ARTICLE") {
      const article = await db.plantCareArticle.create({
        data: {
          slug: slugify(d.title),
          title: d.title,
          excerpt: d.excerpt,
          category: d.category,
          content: d.content,
          imageUrl: d.imageUrl,
          isPublished: true,
        },
      });
      return NextResponse.json({ article }, { status: 201 });
    }

    const review = await db.productReview.update({
      where: { id: d.reviewId },
      data: { isApproved: d.isApproved, moderatedById: admin.id },
    });
    return NextResponse.json({ review });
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
