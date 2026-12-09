"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart } from "lucide-react";
import type { CatalogProductView } from "@/lib/types/catalog";
import { formatINR } from "@/lib/utils";
import { useStorefront } from "./storefront-provider";

export function ProductCard({ product }: { product: CatalogProductView }) {
  const { addToCart, toggleWishlist, wishlistProductIds } = useStorefront();
  const [adding, setAdding] = React.useState(false);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const defaultVariant = product.variants[0];
  const isWishlisted = wishlistProductIds.includes(product.id);
  const inStock = product.totalAvailableStock > 0;
  const primaryTag = product.tags[0] ?? product.categoryName;

  async function handleQuickAdd(e: React.MouseEvent) {
    e.preventDefault();
    if (!defaultVariant || !inStock) return;
    setAdding(true);
    setFeedback(null);
    const res = await addToCart({
      variantId: defaultVariant.id,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantName: defaultVariant.name,
      imageUrl: product.images[0]?.url ?? "/images/cozy-mon.webp",
      unitPrice: defaultVariant.sellingPrice,
      quantity: 1,
    });
    setAdding(false);
    setFeedback(res.ok ? "Added to cart" : res.error ?? "Error");
    setTimeout(() => setFeedback(null), 2000);
  }

  async function handleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    await toggleWishlist(product.id);
  }

  return (
    <article className="group flex flex-col gap-3 rounded-[22px] bg-white p-4 shadow-[0_6px_24px_rgba(60,90,40,.07)] transition-transform duration-300 hover:-translate-y-0.5">
      <Link
        href={`/product/${product.slug}`}
        className="relative flex h-[250px] w-full items-center justify-center overflow-hidden rounded-[16px] bg-gradient-to-b from-[#EEF4E8] to-[#E1EBD8] p-4"
      >
        <Image
          src={product.images[0]?.url ?? "/images/cozy-mon.webp"}
          alt={product.images[0]?.alt ?? product.name}
          fill
          quality={95}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 420px"
          className="object-contain p-3 drop-shadow-[0_12px_12px_rgba(40,70,30,.18)] transition-transform duration-500 group-hover:scale-105"
        />
        {!inStock ? (
          <span className="absolute left-3 top-3 rounded-full bg-[#C83E3E] px-2.5 py-0.5 text-[11px] font-semibold text-white">
            Sold Out
          </span>
        ) : null}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#17210F] shadow-xs hover:bg-white cursor-pointer"
        >
          <Heart
            className={`h-4 w-4 ${
              isWishlisted ? "fill-[#C83E3E] text-[#C83E3E]" : ""
            }`}
          />
        </button>
      </Link>

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            href={`/product/${product.slug}`}
            className="block truncate text-[16px] font-bold text-[#17210F] hover:text-[#4C8F1F]"
          >
            {product.name}
          </Link>
          <small className="block text-[13px] text-[#44543A]">
            {primaryTag}
          </small>
        </div>
        <span className="shrink-0 text-[15px] font-bold text-[#17210F]">
          {formatINR(product.minPrice)}
        </span>
      </div>

      <button
        type="button"
        onClick={handleQuickAdd}
        disabled={!inStock || adding}
        className="mt-auto h-[44px] w-full rounded-[22px] border-0 bg-[#17210F] text-sm font-semibold text-white transition-colors hover:bg-[#2E3B25] disabled:bg-[#DDE8D2] disabled:text-[#44543A] cursor-pointer"
      >
        {adding ? "Adding..." : inStock ? "Add to cart" : "Out of stock"}
      </button>

      {feedback ? (
        <p className="text-center text-xs font-semibold text-[#3F7D1F]">
          {feedback}
        </p>
      ) : null}
    </article>
  );
}
