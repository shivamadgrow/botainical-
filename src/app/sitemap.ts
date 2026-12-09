import type { MetadataRoute } from "next";
import {
  getPublishedCategories,
  getPublishedPlantCareArticles,
  getPublishedProducts,
} from "@/lib/services/catalogue.service";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const [categories, products, articles] = await Promise.all([
    getPublishedCategories(),
    getPublishedProducts(),
    getPublishedPlantCareArticles(),
  ]);

  const staticRoutes = [
    "",
    "/plants",
    "/plant-care",
    "/partner-with-us",
    "/bulk-orders",
    "/about",
    "/contact",
    "/shipping-policy",
    "/return-refund-policy",
    "/privacy-policy",
    "/terms-and-conditions",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));

  const categoryRoutes = categories.map((c) => ({
    url: `${baseUrl}/plants/${c.slug}`,
    lastModified: new Date(),
  }));

  const productRoutes = products.map((p) => ({
    url: `${baseUrl}/product/${p.slug}`,
    lastModified: new Date(),
  }));

  const articleRoutes = articles.map((a) => ({
    url: `${baseUrl}/plant-care/${a.slug}`,
    lastModified: new Date(a.publishedAt),
  }));

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...productRoutes,
    ...articleRoutes,
  ];
}
