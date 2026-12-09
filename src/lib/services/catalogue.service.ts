import { Prisma } from "@prisma/client";
import { ensureDbReady } from "@/lib/db/prisma";
import type {
  CatalogProductView,
  CategoryView,
  PlantCareArticleView,
} from "@/lib/types/catalog";

type ProductWithRelations = Prisma.ProductGetPayload<{
  include: {
    category: true;
    images: true;
    variants: {
      include: {
        inventories: {
          include: { partner: { select: { status: true; deletedAt: true } } };
        };
      };
    };
    reviews: {
      where: { isApproved: true };
      include: { user: { include: { profile: true } } };
    };
  };
}>;

function mapProductToView(p: ProductWithRelations): CatalogProductView {
  const variants = p.variants
    .filter((v) => v.isActive && !v.deletedAt)
    .map((v) => {
      const availableStock = v.inventories
        .filter((inv) => {
          if (!inv.isActive) return false;
          if (inv.sourceType === "OWN") return true;
          return (
            inv.partner?.status === "APPROVED" && !inv.partner.deletedAt
          );
        })
        .reduce(
          (sum, inv) => sum + Math.max(0, inv.availableQty - inv.reservedQty),
          0
        );

      return {
        id: v.id,
        sku: v.sku,
        name: v.name,
        plantSize: v.plantSize,
        potSize: v.potSize,
        potMaterial: v.potMaterial,
        mrp: Number(v.mrp.toString()),
        sellingPrice: Number(v.sellingPrice.toString()),
        availableStock,
      };
    });

  const prices = variants.map((v) => v.sellingPrice);
  const mrps = variants.map((v) => v.mrp);
  const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
  const minMrp = mrps.length > 0 ? Math.min(...mrps) : 0;
  const totalAvailableStock = variants.reduce(
    (sum, v) => sum + v.availableStock,
    0
  );

  const reviewCount = p.reviews.length;
  const averageRating =
    reviewCount > 0
      ? Number(
          (
            p.reviews.reduce((s, r) => s + r.rating, 0) / reviewCount
          ).toFixed(1)
        )
      : null;

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    botanicalName: p.botanicalName,
    shortDescription: p.shortDescription,
    description: p.description,
    categorySlug: p.category.slug,
    categoryName: p.category.name,
    placement: p.placement,
    sunlight: p.sunlight,
    watering: p.watering,
    maintenance: p.maintenance,
    petFriendly: p.petFriendly,
    airPurifying: p.airPurifying,
    isBestseller: p.isBestseller,
    isFeatured: p.isFeatured,
    careInstructions: p.careInstructions,
    replacementPolicy: p.replacementPolicy,
    images: p.images
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((i) => ({ url: i.url, alt: i.alt })),
    variants,
    minPrice,
    minMrp,
    totalAvailableStock,
    averageRating,
    reviewCount,
    reviews: p.reviews.map((r) => ({
      id: r.id,
      authorName: r.user.profile?.fullName ?? "Verified Customer",
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      verifiedPurchase: r.isVerifiedPurchase,
      createdAt: r.createdAt.toISOString(),
    })),
    tags: p.tags,
  };
}

export async function getPublishedCategories(): Promise<CategoryView[]> {
  const db = await ensureDbReady();
  const rows = await db.category.findMany({
    where: { isActive: true, deletedAt: null },
    orderBy: { sortOrder: "asc" },
    include: {
      _count: {
        select: { products: { where: { isPublished: true, deletedAt: null } } },
      },
    },
  });

  return rows.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    imageUrl: c.imageUrl,
    productCount: c._count.products,
  }));
}

export async function getPublishedProducts(opts?: {
  categorySlug?: string;
  query?: string;
}): Promise<CatalogProductView[]> {
  const db = await ensureDbReady();
  const rows = await db.product.findMany({
    where: {
      isPublished: true,
      deletedAt: null,
      category: {
        isActive: true,
        deletedAt: null,
        ...(opts?.categorySlug ? { slug: opts.categorySlug } : {}),
      },
      ...(opts?.query
        ? {
            OR: [
              { name: { contains: opts.query, mode: "insensitive" } },
              { botanicalName: { contains: opts.query, mode: "insensitive" } },
              { shortDescription: { contains: opts.query, mode: "insensitive" } },
              { description: { contains: opts.query, mode: "insensitive" } },
              { category: { name: { contains: opts.query, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    include: {
      category: true,
      images: true,
      variants: {
        include: {
          inventories: {
            include: { partner: { select: { status: true, deletedAt: true } } },
          },
        },
      },
      reviews: {
        where: { isApproved: true },
        include: { user: { include: { profile: true } } },
      },
    },
    orderBy: [{ isBestseller: "desc" }, { createdAt: "desc" }],
  });

  return rows.map(mapProductToView);
}

export async function getPublishedProductBySlug(slug: string): Promise<{
  product: CatalogProductView | null;
  redirectToSlug: string | null;
}> {
  const db = await ensureDbReady();
  const redirect = await db.slugRedirect.findUnique({
    where: { oldSlug: slug },
  });
  if (redirect && redirect.entityType === "PRODUCT") {
    return { product: null, redirectToSlug: redirect.newSlug };
  }

  const row = await db.product.findFirst({
    where: { slug, isPublished: true, deletedAt: null },
    include: {
      category: true,
      images: true,
      variants: {
        include: {
          inventories: {
            include: { partner: { select: { status: true, deletedAt: true } } },
          },
        },
      },
      reviews: {
        where: { isApproved: true },
        include: { user: { include: { profile: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  return {
    product: row ? mapProductToView(row) : null,
    redirectToSlug: null,
  };
}

export async function getPublishedPlantCareArticles(): Promise<
  PlantCareArticleView[]
> {
  const db = await ensureDbReady();
  const rows = await db.plantCareArticle.findMany({
    where: { isPublished: true },
    orderBy: { publishedAt: "desc" },
  });
  return rows.map((a) => ({
    id: a.id,
    slug: a.slug,
    title: a.title,
    excerpt: a.excerpt,
    category: a.category,
    readMinutes: a.readMinutes,
    imageUrl: a.imageUrl,
    content: a.content,
    publishedAt: a.publishedAt.toISOString(),
  }));
}

export async function getPlantCareArticleBySlug(
  slug: string
): Promise<PlantCareArticleView | null> {
  const db = await ensureDbReady();
  const row = await db.plantCareArticle.findFirst({
    where: { slug, isPublished: true },
  });
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    category: row.category,
    readMinutes: row.readMinutes,
    imageUrl: row.imageUrl,
    content: row.content,
    publishedAt: row.publishedAt.toISOString(),
  };
}
