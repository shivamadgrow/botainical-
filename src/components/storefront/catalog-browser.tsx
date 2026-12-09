"use client";

import * as React from "react";
import { SlidersHorizontal, Search } from "lucide-react";
import type { CatalogProductView, CategoryView } from "@/lib/types/catalog";
import { ProductCard } from "./product-card";
import { Button, EmptyState, Modal, Select } from "@/components/ui";

interface CatalogBrowserProps {
  products: CatalogProductView[];
  categories: CategoryView[];
  initialCategory?: string;
  initialQuery?: string;
  initialTag?: string;
  initialSort?: string;
  pageTitle: string;
  pageDescription: string;
}

const PAGE_SIZE = 8;

export function CatalogBrowser({
  products,
  categories,
  initialCategory = "all",
  initialQuery = "",
  initialTag = "",
  initialSort = "popularity",
  pageTitle,
  pageDescription,
}: CatalogBrowserProps) {
  const [category, setCategory] = React.useState(initialCategory);
  const [placement, setPlacement] = React.useState("ALL");
  const [sunlight, setSunlight] = React.useState("ALL");
  const [watering, setWatering] = React.useState("ALL");
  const [maxPrice, setMaxPrice] = React.useState<number>(3000);
  const [inStockOnly, setInStockOnly] = React.useState(false);
  const [sortBy, setSortBy] = React.useState(initialSort);
  const [search, setSearch] = React.useState(initialQuery);
  const [tagFilter, setTagFilter] = React.useState(initialTag);
  const [visibleCount, setVisibleCount] = React.useState(PAGE_SIZE);
  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (category !== "all" && p.categorySlug !== category) return false;
      if (placement !== "ALL" && p.placement !== placement && p.placement !== "BOTH") {
        return false;
      }
      if (sunlight !== "ALL" && p.sunlight !== sunlight) return false;
      if (watering !== "ALL" && p.watering !== watering) return false;
      if (p.minPrice > maxPrice) return false;
      if (inStockOnly && p.totalAvailableStock <= 0) return false;
      if (tagFilter && !p.tags.includes(tagFilter)) return false;
      if (q) {
        const hay = [
          p.name,
          p.botanicalName ?? "",
          p.shortDescription,
          p.categoryName,
          ...p.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === "price-asc") {
      sorted.sort((a, b) => a.minPrice - b.minPrice);
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => b.minPrice - a.minPrice);
    } else if (sortBy === "newest") {
      sorted.reverse();
    } else {
      sorted.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller));
    }
    return sorted;
  }, [
    products,
    category,
    placement,
    sunlight,
    watering,
    maxPrice,
    inStockOnly,
    tagFilter,
    search,
    sortBy,
  ]);

  const visibleProducts = filtered.slice(0, visibleCount);

  function resetFilters() {
    setCategory(initialCategory === "all" ? "all" : initialCategory);
    setPlacement("ALL");
    setSunlight("ALL");
    setWatering("ALL");
    setMaxPrice(3000);
    setInStockOnly(false);
    setSearch("");
    setTagFilter("");
    setVisibleCount(PAGE_SIZE);
  }

  const FilterControls = (
    <div className="space-y-5 text-sm">
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#777F75]">
          Category
        </label>
        <Select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setVisibleCount(PAGE_SIZE);
          }}
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </Select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#777F75]">
          Placement
        </label>
        <Select value={placement} onChange={(e) => setPlacement(e.target.value)}>
          <option value="ALL">All Spaces</option>
          <option value="INDOOR">Indoor</option>
          <option value="OUTDOOR">Outdoor / Balcony</option>
        </Select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#777F75]">
          Sunlight Requirement
        </label>
        <Select value={sunlight} onChange={(e) => setSunlight(e.target.value)}>
          <option value="ALL">Any Light</option>
          <option value="LOW_LIGHT">Low Light</option>
          <option value="INDIRECT_BRIGHT">Indirect Bright</option>
          <option value="PARTIAL_SUN">Partial Sun</option>
          <option value="FULL_SUN">Full Sun</option>
        </Select>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#777F75]">
          Watering Need
        </label>
        <Select value={watering} onChange={(e) => setWatering(e.target.value)}>
          <option value="ALL">Any Watering</option>
          <option value="LOW">Low Water</option>
          <option value="MODERATE">Moderate</option>
          <option value="FREQUENT">Frequent</option>
        </Select>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-wider text-[#777F75]">
            Max Price
          </span>
          <span className="font-semibold text-[#173D2B]">₹{maxPrice}</span>
        </div>
        <input
          type="range"
          min={300}
          max={3000}
          step={100}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#173D2B]"
        />
      </div>

      <label className="flex items-center gap-2.5 text-sm text-[#202820] cursor-pointer">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) => setInStockOnly(e.target.checked)}
          className="h-4 w-4 rounded border-[#E5E9E1] accent-[#173D2B]"
        />
        In stock only
      </label>

      <Button
        variant="outline"
        size="sm"
        onClick={resetFilters}
        className="w-full"
      >
        Reset Filters
      </Button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-[#E5E9E1] pb-6">
        <h1 className="font-display text-3xl font-semibold text-[#173D2B] sm:text-4xl">
          {pageTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#777F75]">
          {pageDescription}
        </p>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777F75]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter within results..."
              className="h-10 w-full rounded-md border border-[#E5E9E1] bg-white pl-9 pr-3 text-sm text-[#202820] focus:border-[#356B45] focus:outline-none"
            />
          </div>
          <Button
            variant="outline"
            size="md"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-[#777F75]">
            {filtered.length} product{filtered.length === 1 ? "" : "s"}
          </span>
          <Select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort products"
            className="w-44"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="newest">Newest Arrivals</option>
          </Select>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-28 rounded-lg border border-[#E5E9E1] bg-[#EDF3E9]/35 p-5">
            <h2 className="mb-4 font-serif text-lg font-semibold text-[#173D2B]">
              Refine Plants
            </h2>
            {FilterControls}
          </div>
        </aside>

        <div className="lg:col-span-9">
          {visibleProducts.length === 0 ? (
            <EmptyState
              title="No plants match those filters"
              description="Try loosening your sunlight, price, or stock filters to explore more Delhi NCR nursery plants."
              action={
                <Button variant="outline" onClick={resetFilters}>
                  Clear All Filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {visibleProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {visibleCount < filtered.length ? (
                <div className="mt-10 flex justify-center">
                  <Button
                    variant="outline"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  >
                    Load More ({filtered.length - visibleCount} remaining)
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>

      <Modal
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filter Plants & Pots"
        variant="drawer"
      >
        {FilterControls}
      </Modal>
    </div>
  );
}
