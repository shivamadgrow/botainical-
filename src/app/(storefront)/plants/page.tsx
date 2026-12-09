import type { Metadata } from "next";
import {
  getPublishedCategories,
  getPublishedProducts,
} from "@/lib/services/catalogue.service";
import { CatalogBrowser } from "@/components/storefront/catalog-browser";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All Plants, Planters & Garden Supplies",
  description:
    "Browse indoor plants, outdoor shrubs, flowering varieties, terracotta pots, and organic potting mixes delivered across Delhi NCR.",
  alternates: { canonical: "/plants" },
};

export default async function PlantsPage({
  searchParams,
}: PageProps<"/plants">) {
  const [sp, categories, products] = await Promise.all([
    searchParams,
    getPublishedCategories(),
    getPublishedProducts(),
  ]);
  const tag = typeof sp.tag === "string" ? sp.tag : "";
  const sort = typeof sp.sort === "string" ? sp.sort : "popularity";
  const q = typeof sp.q === "string" ? sp.q : "";

  return (
    <CatalogBrowser
      products={products}
      categories={categories}
      initialTag={tag}
      initialSort={sort}
      initialQuery={q}
      pageTitle="Nursery Plants & Gardening Supplies"
      pageDescription="Live stock from our Chhatarpur nursery and verified Delhi NCR partner nurseries. Filter by sunlight, watering needs, space, and budget."
    />
  );
}
