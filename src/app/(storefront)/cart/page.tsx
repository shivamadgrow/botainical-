"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, MapPin, Trash2 } from "lucide-react";
import { useStorefront } from "@/components/storefront/storefront-provider";
import { formatINR } from "@/lib/utils";
import { EmptyState } from "@/components/ui";

export default function CartPage() {
  const {
    cartItems,
    refreshCounts,
    pincode,
    serviceability,
    setPincodeModalOpen,
  } = useStorefront();
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);

  const totalCount = cartItems.reduce((s, i) => s + i.quantity, 0);
  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );

  const estimatedDelivery =
    serviceability?.serviceable && serviceability.freeDeliveryAbove !== undefined
      ? subtotal >= serviceability.freeDeliveryAbove
        ? 0
        : serviceability.deliveryFee ?? 0
      : 0;

  async function updateQty(variantId: string, quantity: number) {
    setUpdatingId(variantId);
    await fetch("/api/cart", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variantId, quantity }),
    });
    await refreshCounts();
    setUpdatingId(null);
  }

  async function removeItem(variantId: string) {
    setUpdatingId(variantId);
    await fetch(`/api/cart?variantId=${encodeURIComponent(variantId)}`, {
      method: "DELETE",
    });
    await refreshCounts();
    setUpdatingId(null);
  }

  return (
    <div className="min-h-[75vh] bg-gradient-to-br from-[#E9EEE3] to-[#DCE5D2] py-10">
      <div className="mx-auto max-w-[1000px] px-4 sm:px-8">
        <div className="mb-8 flex items-center justify-between">
          <Link
            href="/plants"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#17210F] shadow-xs hover:bg-[#F1F7EC]"
            aria-label="Back to plants"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="font-serif text-[24px] font-medium text-[#17210F]">
            Cart
          </h1>
          <small className="text-sm font-medium text-[#3C4A32]">
            {totalCount} item{totalCount === 1 ? "" : "s"}
          </small>
        </div>

        {cartItems.length === 0 ? (
          <EmptyState
            title="Your cart is empty."
            description="Explore our Cozy Greenery plant collection and add your favorites."
            action={
              <Link
                href="/plants"
                className="inline-flex h-11 items-center rounded-[22px] bg-[#1C1C1C] px-6 text-sm font-semibold text-white hover:bg-[#2E3B25]"
              >
                Explore Plants
              </Link>
            }
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="divide-y divide-[#CFDAC4] lg:col-span-7">
              {cartItems.map((item) => (
                <div
                  key={item.variantId}
                  className="flex items-center gap-4 py-4"
                >
                  <Link
                    href={`/product/${item.productSlug}`}
                    className="relative h-[92px] w-[84px] shrink-0"
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      fill
                      sizes="84px"
                      className="object-contain"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${item.productSlug}`}
                      className="block truncate text-[17px] font-medium text-[#17210F] hover:underline"
                    >
                      {item.productName}
                    </Link>
                    <span className="my-1.5 inline-block rounded-[14px] border border-[#BBC9AE] px-2.5 py-0.5 text-xs text-[#3C4A32]">
                      {item.variantName}
                    </span>
                    <b className="block text-[16px] font-semibold text-[#17210F]">
                      {formatINR(item.unitPrice)}
                    </b>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-2.5 text-[15px] font-medium text-[#17210F]">
                      <button
                        type="button"
                        disabled={updatingId === item.variantId}
                        onClick={() =>
                          void updateQty(item.variantId, item.quantity + 1)
                        }
                        aria-label="Add"
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-lg text-[#17210F] shadow-xs hover:bg-[#F1F7EC] cursor-pointer"
                      >
                        +
                      </button>
                      <span className="w-5 text-center">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={updatingId === item.variantId}
                        onClick={() =>
                          void updateQty(item.variantId, item.quantity - 1)
                        }
                        aria-label="Remove"
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-lg text-[#17210F] shadow-xs hover:bg-[#F1F7EC] cursor-pointer"
                      >
                        −
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeItem(item.variantId)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#C83E3E] hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <aside className="lg:col-span-5">
              <div className="space-y-4 rounded-[24px] bg-[#BECDB4]/55 p-6 text-[15px] text-[#17210F]">
                <div className="flex items-center justify-between rounded-2xl bg-white/60 px-3.5 py-2.5 text-xs">
                  <span className="flex items-center gap-1.5 font-medium">
                    <MapPin className="h-3.5 w-3.5 text-[#3F7D1F]" />
                    {pincode ? `Delhi NCR Pin: ${pincode}` : "Verify Pincode"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPincodeModalOpen(true)}
                    className="font-semibold text-[#3F7D1F] hover:underline cursor-pointer"
                  >
                    {pincode ? "Change" : "Check"}
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <span>Subtotal</span>
                  <b>{formatINR(subtotal)}</b>
                </div>
                <div className="flex items-center justify-between">
                  <span>Delivery</span>
                  <i className="rounded-[12px] bg-[#D6F0BF] px-3 py-0.5 text-[13px] font-semibold not-italic">
                    {estimatedDelivery === 0
                      ? "Free"
                      : formatINR(estimatedDelivery)}
                  </i>
                </div>
                <div className="flex items-center justify-between border-t border-[#CFDAC4] pt-3 text-[18px]">
                  <b>Total</b>
                  <b>{formatINR(subtotal + estimatedDelivery)}</b>
                </div>

                <Link
                  href="/checkout"
                  className="mt-2 flex h-[58px] w-full items-center justify-center rounded-[29px] bg-[#1C1C1C] text-base font-medium text-white transition-colors hover:bg-[#2E3B25]"
                >
                  Continue to Checkout
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
