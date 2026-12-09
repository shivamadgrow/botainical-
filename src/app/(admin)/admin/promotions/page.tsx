import { ensureDbReady } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminPromotionsClient } from "@/components/admin/admin-promotions-client";

export const dynamic = "force-dynamic";

export default async function AdminPromotionsPage() {
  await requireAdmin();
  const db = await ensureDbReady();

  const [coupons, banners, reviews] = await Promise.all([
    db.coupon.findMany({ orderBy: { createdAt: "desc" } }),
    db.banner.findMany({ orderBy: { sortOrder: "asc" } }),
    db.productReview.findMany({
      include: {
        product: { select: { name: true } },
        user: { include: { profile: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <AdminPromotionsClient
      coupons={coupons.map((c) => ({
        id: c.id,
        code: c.code,
        description: c.description,
        discountType: c.discountType,
        discountValue: c.discountValue.toString(),
        minOrderAmount: c.minOrderAmount.toString(),
        usedCount: c.usedCount,
        isActive: c.isActive,
      }))}
      banners={banners.map((b) => ({
        id: b.id,
        title: b.title,
        placement: b.placement,
        isActive: b.isActive,
      }))}
      reviews={reviews.map((r) => ({
        id: r.id,
        productName: r.product.name,
        authorName: r.user.profile?.fullName ?? "Verified Customer",
        rating: r.rating,
        comment: r.comment,
        isApproved: r.isApproved,
      }))}
    />
  );
}
