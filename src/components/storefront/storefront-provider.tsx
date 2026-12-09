"use client";

import * as React from "react";
import type { ServiceabilityResult } from "@/lib/types/catalog";

export interface CartDrawerItem {
  variantId: string;
  productId: string;
  productSlug: string;
  productName: string;
  variantName: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
}

interface StorefrontContextValue {
  pincode: string;
  serviceability: ServiceabilityResult | null;
  checkingPincode: boolean;
  pincodeModalOpen: boolean;
  setPincodeModalOpen: (open: boolean) => void;
  checkPincode: (pin: string) => Promise<ServiceabilityResult>;
  cartCount: number;
  cartItems: CartDrawerItem[];
  wishlistProductIds: string[];
  refreshCounts: () => Promise<void>;
  addToCart: (item: CartDrawerItem) => Promise<{ ok: boolean; error?: string }>;
  toggleWishlist: (productId: string) => Promise<{ ok: boolean; saved: boolean }>;
}

const StorefrontContext = React.createContext<StorefrontContextValue | null>(
  null
);

export function StorefrontProvider({
  children,
  initialPincode = "",
}: {
  children: React.ReactNode;
  initialPincode?: string;
}) {
  const [pincode, setPincode] = React.useState(initialPincode);
  const [serviceability, setServiceability] =
    React.useState<ServiceabilityResult | null>(null);
  const [checkingPincode, setCheckingPincode] = React.useState(false);
  const [pincodeModalOpen, setPincodeModalOpen] = React.useState(false);
  const [cartItems, setCartItems] = React.useState<CartDrawerItem[]>([]);
  const [wishlistProductIds, setWishlistProductIds] = React.useState<string[]>(
    []
  );

  const refreshCounts = React.useCallback(async () => {
    try {
      const [cartRes, wishRes] = await Promise.all([
        fetch("/api/cart", { cache: "no-store" }),
        fetch("/api/wishlist", { cache: "no-store" }),
      ]);
      if (cartRes.ok) {
        const data = await cartRes.json();
        setCartItems(Array.isArray(data.items) ? data.items : []);
      }
      if (wishRes.ok) {
        const data = await wishRes.json();
        setWishlistProductIds(
          Array.isArray(data.productIds) ? data.productIds : []
        );
      }
    } catch {
      // Ignore transient network errors during initial hydration
    }
  }, []);

  const checkPincode = React.useCallback(
    async (pin: string): Promise<ServiceabilityResult> => {
      const clean = pin.trim();
      setCheckingPincode(true);
      try {
        const res = await fetch(
          `/api/pincodes/check?pincode=${encodeURIComponent(clean)}`,
          { cache: "no-store" }
        );
        const data: ServiceabilityResult = await res.json();
        setPincode(clean);
        setServiceability(data);
        return data;
      } catch {
        const fallback: ServiceabilityResult = {
          pincode: clean,
          serviceable: false,
          message: "Unable to verify pincode right now. Please try again.",
        };
        setServiceability(fallback);
        return fallback;
      } finally {
        setCheckingPincode(false);
      }
    },
    []
  );

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [cartRes, wishRes] = await Promise.all([
          fetch("/api/cart", { cache: "no-store" }),
          fetch("/api/wishlist", { cache: "no-store" }),
        ]);
        if (!active) return;
        if (cartRes.ok) {
          const data = await cartRes.json();
          if (active) setCartItems(Array.isArray(data.items) ? data.items : []);
        }
        if (wishRes.ok) {
          const data = await wishRes.json();
          if (active) {
            setWishlistProductIds(
              Array.isArray(data.productIds) ? data.productIds : []
            );
          }
        }
        if (initialPincode && /^\d{6}$/.test(initialPincode)) {
          const pinRes = await fetch(
            `/api/pincodes/check?pincode=${encodeURIComponent(initialPincode)}`,
            { cache: "no-store" }
          );
          if (pinRes.ok && active) {
            const pinData: ServiceabilityResult = await pinRes.json();
            setServiceability(pinData);
          }
        }
      } catch {
        // Ignore transient hydration fetch errors
      }
    })();
    return () => {
      active = false;
    };
  }, [initialPincode]);

  const addToCart = React.useCallback(
    async (item: CartDrawerItem) => {
      try {
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            variantId: item.variantId,
            quantity: item.quantity,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error ?? "Unable to add to cart" };
        }
        setCartItems(Array.isArray(data.items) ? data.items : []);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error while updating cart." };
      }
    },
    []
  );

  const toggleWishlist = React.useCallback(async (productId: string) => {
    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (!res.ok) {
        return { ok: false, saved: false };
      }
      const data = await res.json();
      setWishlistProductIds(
        Array.isArray(data.productIds) ? data.productIds : []
      );
      return { ok: true, saved: Boolean(data.saved) };
    } catch {
      return { ok: false, saved: false };
    }
  }, []);

  const cartCount = React.useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const value = React.useMemo<StorefrontContextValue>(
    () => ({
      pincode,
      serviceability,
      checkingPincode,
      pincodeModalOpen,
      setPincodeModalOpen,
      checkPincode,
      cartCount,
      cartItems,
      wishlistProductIds,
      refreshCounts,
      addToCart,
      toggleWishlist,
    }),
    [
      pincode,
      serviceability,
      checkingPincode,
      pincodeModalOpen,
      checkPincode,
      cartCount,
      cartItems,
      wishlistProductIds,
      refreshCounts,
      addToCart,
      toggleWishlist,
    ]
  );

  return (
    <StorefrontContext.Provider value={value}>
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const ctx = React.useContext(StorefrontContext);
  if (!ctx) {
    throw new Error("useStorefront must be used inside StorefrontProvider");
  }
  return ctx;
}
