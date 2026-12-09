import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getPublishedCategories,
  getPublishedProducts,
} from "@/lib/services/catalogue.service";
import { CatalogBrowser } from "@/components/storefront/catalog-browser";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/plants/[category]">): Promise<Metadata> {
  const { category } = await params;
  const categories = await getPublishedCategories();
  const cat = categories.find((c) => c.slug === category);
  if (!cat) return { title: "Category Not Found" };

  return {
    title: `${cat.name} in Delhi NCR`,
    description: cat.description,
    alternates: { canonical: `/plants/${cat.slug}` },
  };
}

export default async function CategoryPlantsPage({
  params,
}: PageProps<"/plants/[category]">) {
  const { category } = await params;
  const [categories, products] = await Promise.all([
    getPublishedCategories(),
    getPublishedProducts(),
  ]);
  const cat = categories.find((c) => c.slug === category);
  if (!cat) notFound();

  return (
    <CatalogBrowser
      products={products}
      categories={categories}
      initialCategory={cat.slug}
      pageTitle={cat.name}
      pageDescription={cat.description}
    />
  );
}
