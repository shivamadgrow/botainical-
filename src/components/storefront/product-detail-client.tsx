"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Hand,
  Heart,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Sprout,
  Sun,
} from "lucide-react";
import type { CatalogProductView } from "@/lib/types/catalog";
import { formatINR } from "@/lib/utils";
import { Button, Input } from "@/components/ui";
import { useStorefront } from "./storefront-provider";
import { ProductCard } from "./product-card";

const MOISTURE_DASH: Record<string, number> = {
  LOW: 115,
  MODERATE: 215,
  FREQUENT: 280,
};

const LIGHT_DASH: Record<string, number> = {
  LOW_LIGHT: 110,
  INDIRECT_BRIGHT: 170,
  PARTIAL_SUN: 225,
  FULL_SUN: 290,
};

const GROWTH_DASH: Record<string, number> = {
  EASY: 120,
  MODERATE: 185,
  EXPERT: 250,
};

export function ProductDetailClient({
  product,
  relatedProducts,
}: {
  product: CatalogProductView;
  relatedProducts: CatalogProductView[];
}) {
  const router = useRouter();
  const {
    pincode,
    serviceability,
    checkPincode,
    checkingPincode,
    addToCart,
    toggleWishlist,
    wishlistProductIds,
  } = useStorefront();

  const [selectedVariantId, setSelectedVariantId] = React.useState(
    product.variants[0]?.id ?? ""
  );
  const [quantity, setQuantity] = React.useState(1);
  const [pinInput, setPinInput] = React.useState(pincode);
  const [adding, setAdding] = React.useState(false);
  const [cartNotice, setCartNotice] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const variant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];
  const isWishlisted = wishlistProductIds.includes(product.id);
  const available = variant?.availableStock ?? 0;
  const maxOrderQty = Math.max(1, Math.min(available, 20));

  async function handleAddToCart(redirectToCart = false) {
    if (!variant || available <= 0) return;
    setAdding(true);
    setCartNotice(null);
    const res = await addToCart({
      variantId: variant.id,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantName: variant.name,
      imageUrl: product.images[0]?.url ?? "/images/cozy-mon.webp",
      unitPrice: variant.sellingPrice,
      quantity,
    });
    setAdding(false);
    if (res.ok && redirectToCart) {
      router.push("/cart");
      return;
    }
    setCartNotice(
      res.ok
        ? { type: "success", text: "Added to your Cozy Greenery cart." }
        : { type: "error", text: res.error ?? "Unable to add item." }
    );
  }

  async function handlePinCheck(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(pinInput.trim())) return;
    await checkPincode(pinInput.trim());
  }

  const activeImg = product.images[0] ?? {
    url: "/images/cozy-mon.webp",
    alt: product.name,
  };

  const carePills = [
    {
      label: ["Moisture", "Level"],
      dash: MOISTURE_DASH[product.watering] ?? 215,
      icon: Droplets,
      pos: { left: "3%", top: "8%" },
    },
    {
      label: ["Light", "Absorption"],
      dash: LIGHT_DASH[product.sunlight] ?? 170,
      icon: Sun,
      pos: { right: "3%", top: "21%" },
    },
    {
      label: ["Growth", "Stage"],
      dash: GROWTH_DASH[product.maintenance] ?? 120,
      icon: Sprout,
      pos: { left: "3%", top: "50%" },
    },
  ];

  return (
    <div className="bg-gradient-to-b from-[#DCE6D2]/65 via-[#F1F7EC] to-white pb-16">
      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-8 lg:px-10">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-[#44543A]">
          <Link href="/" className="hover:text-[#17210F]">
            Home
          </Link>{" "}
          /{" "}
          <Link
            href={`/plants/${product.categorySlug}`}
            className="hover:text-[#17210F]"
          >
            {product.categoryName}
          </Link>{" "}
          / <span className="font-semibold text-[#17210F]">{product.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left Visual Canvas with Cozy Greenery Glassmorphic Care Rings */}
          <div className="lg:col-span-6">
            <div className="relative h-[460px] w-full overflow-hidden rounded-[36px] bg-gradient-to-b from-[#DCE6D2] to-[#E8EEE1] sm:h-[540px]">
              <div className="absolute left-[7%] right-[7%] top-[44px] bottom-[24px]">
                <Image
                  src={activeImg.url}
                  alt={activeImg.alt}
                  fill
                  priority
                  quality={95}
                  sizes="(max-width: 1024px) 100vw, 600px"
                  className="object-contain object-bottom drop-shadow-[0_14px_18px_rgba(40,70,30,.20)]"
                />
              </div>

              {carePills.map((pill) => {
                const Icon = pill.icon;
                return (
                  <div
                    key={pill.label[0]}
                    style={pill.pos}
                    className="absolute z-[4] flex h-[118px] w-[76px] flex-col items-center justify-center gap-1.5 rounded-[38px] bg-white/45 text-center text-[11.5px] font-medium leading-[1.2] text-[#17210F] backdrop-blur-md"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 76 118"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      <rect
                        x="3"
                        y="3"
                        width="70"
                        height="112"
                        rx="35"
                        fill="none"
                        stroke="#7BE05A"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={`${pill.dash} 340`}
                      />
                    </svg>
                    <Icon className="h-[22px] w-[22px] text-[#17210F]" />
                    <span>
                      {pill.label[0]}
                      <br />
                      {pill.label[1]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Frosted Bottom-Sheet Inspired Details Card */}
          <div className="lg:col-span-6">
            <div className="flex flex-col gap-4 rounded-[36px] bg-[#ECF2E6]/85 p-6 shadow-sm backdrop-blur-md sm:p-8">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 rounded-[22px] bg-white/75 px-4 py-2 text-[13px] font-medium text-[#17210F]">
                  <Hand className="h-4 w-4 text-[#4C8F1F]" />
                  {product.maintenance === "EASY"
                    ? "Easy Care"
                    : `${product.maintenance} Care`}
                </span>
                <button
                  type="button"
                  onClick={() => void toggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                  className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#17210F] shadow-xs cursor-pointer"
                >
                  <Heart
                    className={`h-5 w-5 ${
                      isWishlisted ? "fill-[#C83E3E] text-[#C83E3E]" : ""
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <h1 className="font-serif text-[28px] font-medium text-[#17210F] sm:text-[32px]">
                    {product.name}
                  </h1>
                  {product.botanicalName ? (
                    <p className="text-xs italic text-[#44543A]">
                      {product.botanicalName}
                    </p>
                  ) : null}
                </div>
                <span className="font-serif text-[26px] font-medium text-[#17210F]">
                  {formatINR(variant?.sellingPrice ?? product.minPrice)}
                </span>
              </div>

              {/* Tag Pills (#D6F0BF) */}
              <div className="flex flex-wrap gap-2">
                {product.tags.slice(0, 4).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-[20px] bg-[#D6F0BF] px-3.5 py-2 text-[13px] font-medium text-[#17210F]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <p className="text-sm leading-relaxed text-[#2E3B25]">
                {product.description}
              </p>

              {/* Variant Selector */}
              {product.variants.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#44543A]">
                    Select Pot / Size ({available > 0 ? `${available} in stock` : "Sold out"})
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {product.variants.map((v) => {
                      const selected = v.id === variant?.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setSelectedVariantId(v.id);
                            setQuantity(1);
                          }}
                          className={`flex items-center justify-between rounded-[18px] border px-4 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                            selected
                              ? "border-[#17210F] bg-white font-semibold"
                              : "border-[#BBC9AE] bg-white/50 hover:bg-white"
                          }`}
                        >
                          <span>{v.name}</span>
                          <span>{formatINR(v.sellingPrice)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Quantity & Buy Now / Add to cart */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <div className="flex items-center rounded-[28px] bg-white px-2">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="flex h-12 w-9 items-center justify-center text-[#17210F] disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center text-sm font-semibold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= maxOrderQty}
                    onClick={() =>
                      setQuantity((q) => Math.min(maxOrderQty, q + 1))
                    }
                    className="flex h-12 w-9 items-center justify-center text-[#17210F] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={available <= 0 || adding}
                  onClick={() => void handleAddToCart(true)}
                  className="h-[54px] flex-1 rounded-[29px] bg-[#1C1C1C] px-6 text-base font-medium text-white transition-colors hover:bg-[#2E3B25] disabled:opacity-50 cursor-pointer"
                >
                  {adding
                    ? "Adding..."
                    : available > 0
                    ? "Buy Now"
                    : "Out of Stock"}
                </button>

                <button
                  type="button"
                  disabled={available <= 0 || adding}
                  onClick={() => void handleAddToCart(false)}
                  className="h-[54px] rounded-[29px] border border-[#17210F] bg-white px-5 text-sm font-semibold text-[#17210F] hover:bg-[#EEF4E8] disabled:opacity-50 cursor-pointer"
                >
                  Add to cart
                </button>
              </div>

              {cartNotice ? (
                <div
                  className={`rounded-2xl px-4 py-2.5 text-xs font-semibold ${
                    cartNotice.type === "success"
                      ? "bg-[#D6F0BF] text-[#17210F]"
                      : "bg-[#FCECEC] text-[#C83E3E]"
                  }`}
                >
                  {cartNotice.text}{" "}
                  {cartNotice.type === "success" ? (
                    <Link href="/cart" className="underline ml-1">
                      View Cart →
                    </Link>
                  ) : null}
                </div>
              ) : null}

              {/* Delhi NCR Pincode Checker */}
              <div className="rounded-[22px] bg-white/70 p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#17210F]">
                  <MapPin className="h-3.5 w-3.5 text-[#3F7D1F]" />
                  Check Delhi NCR Delivery Pincode
                </p>
                <form onSubmit={handlePinCheck} className="mt-2 flex gap-2">
                  <div className="flex-1">
                    <Input
                      placeholder="Enter 6-digit pincode (e.g. 110017)"
                      value={pinInput}
                      maxLength={6}
                      onChange={(e) =>
                        setPinInput(
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        )
                      }
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="secondary"
                    loading={checkingPincode}
                    disabled={pinInput.length !== 6}
                  >
                    Check
                  </Button>
                </form>
                {serviceability ? (
                  <p
                    className={`mt-2 flex items-start gap-1.5 text-xs font-medium ${
                      serviceability.serviceable
                        ? "text-[#3F7D1F]"
                        : "text-[#C83E3E]"
                    }`}
                  >
                    {serviceability.serviceable ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{serviceability.message}</span>
                  </p>
                ) : null}
              </div>

              <div className="space-y-2 text-xs text-[#44543A]">
                <p>
                  <strong className="text-[#17210F]">Care:</strong>{" "}
                  {product.careInstructions}
                </p>
                <p className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#3F7D1F]" />
                  {product.replacementPolicy}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Genuine Customer Reviews */}
        <section className="mt-14 border-t border-[#DDE8D2] pt-10">
          <h2 className="font-serif text-2xl font-medium text-[#17210F]">
            Verified Customer Reviews
          </h2>
          {product.reviews && product.reviews.length > 0 ? (
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {product.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-[20px] bg-white p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#17210F]">
                      {rev.authorName}
                    </span>
                    <span className="rounded-full bg-[#D6F0BF] px-2.5 py-0.5 font-semibold">
                      {rev.rating} / 5
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-[#2E3B25]">{rev.comment}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-[#44543A]">
              No verified customer reviews yet for this plant. Customers with
              delivered orders can submit feedback from their order page.
            </p>
          )}
        </section>

        {relatedProducts.length > 0 ? (
          <section className="mt-14 border-t border-[#DDE8D2] pt-10">
            <h2 className="mb-6 font-serif text-2xl font-medium text-[#17210F]">
              More from Our Collection
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
