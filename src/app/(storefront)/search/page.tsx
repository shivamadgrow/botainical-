import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedProducts } from "@/lib/services/catalogue.service";
import { ProductCard } from "@/components/storefront/product-card";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search Plants & Supplies",
  description: "Search published plants, pots, soil, and gardening tools.",
};

export default async function SearchPage({
  searchParams,
}: PageProps<"/search">) {
  const sp = await searchParams;
  const query = typeof sp.q === "string" ? sp.q.trim() : "";

  const matches = query ? await getPublishedProducts({ query }) : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-semibold text-[#173D2B]">
        {query ? `Search results for "${query}"` : "Search Our Nursery"}
      </h1>
      <p className="mt-1 text-sm text-[#777F75]">
        {query
          ? `${matches.length} published item${matches.length === 1 ? "" : "s"} matched.`
          : "Use the search bar above to find plants by name, care level, category, or space."}
      </p>

      <div className="mt-8">
        {!query ? (
          <EmptyState
            title="Start typing to search"
            description="Try searching for Monstera, Terracotta, Bougainvillea, or Soil."
            action={
              <Link
                href="/plants"
                className="inline-flex h-10 items-center rounded-md bg-[#173D2B] px-5 text-sm font-medium text-white hover:bg-[#356B45]"
              >
                Browse All Plants
              </Link>
            }
          />
        ) : matches.length === 0 ? (
          <EmptyState
            title={`No matches for "${query}"`}
            description="Check your spelling or explore our full Delhi NCR nursery catalogue."
            action={
              <Link
                href="/plants"
                className="inline-flex h-10 items-center rounded-md bg-[#173D2B] px-5 text-sm font-medium text-white hover:bg-[#356B45]"
              >
                Explore All Categories
              </Link>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {matches.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
