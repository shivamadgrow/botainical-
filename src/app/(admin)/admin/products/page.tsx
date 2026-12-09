import { ensureDbReady } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminProductsClient } from "@/components/admin/admin-products-client";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await requireAdmin();
  const db = await ensureDbReady();

  const [categories, products] = await Promise.all([
    db.category.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { products: true } } },
      orderBy: { sortOrder: "asc" },
    }),
    db.product.findMany({
      where: { deletedAt: null },
      include: { category: true, variants: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <AdminProductsClient
      categories={categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        isActive: c.isActive,
        productCount: c._count.products,
      }))}
      products={products.map((p) => {
        const prices = p.variants.map((v) => Number(v.sellingPrice.toString()));
        return {
          id: p.id,
          name: p.name,
          slug: p.slug,
          categoryName: p.category.name,
          isPublished: p.isPublished,
          isBestseller: p.isBestseller,
          variantCount: p.variants.length,
          minPrice: prices.length > 0 ? Math.min(...prices) : 0,
        };
      })}
    />
  );
}
