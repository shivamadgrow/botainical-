"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Heart,
  MapPin,
  Menu,
  Search,
  ShoppingCart,
  Sprout,
  User,
  X,
} from "lucide-react";
import { useStorefront } from "@/components/storefront/storefront-provider";
import { Button, Input, Modal } from "@/components/ui";

export function SiteHeader({
  userRole,
  userName,
}: {
  userRole?: string | null;
  userName?: string | null;
}) {
  const router = useRouter();
  const {
    pincode,
    serviceability,
    checkingPincode,
    pincodeModalOpen,
    setPincodeModalOpen,
    checkPincode,
    cartCount,
    wishlistProductIds,
  } = useStorefront();

  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [searchModalOpen, setSearchModalOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [pinInput, setPinInput] = React.useState(pincode);

  function openPincodeModal() {
    if (pincode) setPinInput(pincode);
    setPincodeModalOpen(true);
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;
    setMobileMenuOpen(false);
    setSearchModalOpen(false);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  async function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(pinInput.trim())) return;
    await checkPincode(pinInput.trim());
  }

  const portalHref =
    userRole === "ADMIN" || userRole === "SUPER_ADMIN"
      ? "/admin"
      : userRole === "PARTNER"
      ? "/partner/dashboard"
      : userName
      ? "/account"
      : "/login";

  return (
    <>
      <header className="relative z-40 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-20 max-w-[1200px] items-center justify-between px-4 sm:px-8 lg:h-24 lg:px-10">
          {/* Left Navigation Links (matches Cozy Greenery .nav .l) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-8 text-[15px] font-semibold lg:flex lg:w-[340px]"
          >
            <Link href="/" className="text-[#17210F] hover:text-[#4C8F1F]">
              Home
            </Link>
            <Link
              href="/plants"
              className="text-[#44543A] hover:text-[#17210F]"
            >
              Products
            </Link>
            <Link
              href="/about"
              className="text-[#44543A] hover:text-[#17210F]"
            >
              About Us
            </Link>
            <Link
              href="/plant-care"
              className="text-[#44543A] hover:text-[#17210F]"
            >
              Blogs
            </Link>
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#17210F] hover:bg-[#EEF4E8] lg:hidden cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>

          {/* Center Brand Logo (matches Cozy Greenery .logo) */}
          <Link
            href="/"
            className="flex items-center gap-1.5 font-serif text-[22px] font-medium text-[#17210F] sm:text-[28px]"
          >
            <Sprout className="h-7 w-7 text-[#4C8F1F]" strokeWidth={1.9} />
            <span>
              Cozy <b className="font-medium text-[#4C8F1F]">Greenery</b>
            </span>
          </Link>

          {/* Right Controls (matches Cozy Greenery .nav .r) */}
          <div className="flex items-center justify-end gap-2 lg:w-[340px] lg:gap-2.5">
            <button
              type="button"
              onClick={openPincodeModal}
              title="Check Delhi NCR Delivery Pincode"
              className="inline-flex items-center gap-1 rounded-full border border-[#DDE8D2] bg-[#F1F7EC] px-2.5 py-1.5 text-xs font-semibold text-[#2E3B25] hover:border-[#4C8F1F] cursor-pointer"
            >
              <MapPin className="h-3.5 w-3.5 text-[#3F7D1F]" />
              <span>
                {serviceability?.serviceable
                  ? `${serviceability.pincode}`
                  : pincode || "Pin"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              aria-label="Search"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-transparent text-[#17210F] hover:bg-[#EEF4E8] cursor-pointer"
            >
              <Search className="h-[22px] w-[22px]" strokeWidth={1.8} />
            </button>

            <Link
              href="/cart"
              aria-label="Cart"
              className="relative flex h-11 w-11 items-center justify-center rounded-full bg-transparent text-[#17210F] hover:bg-[#EEF4E8]"
            >
              <ShoppingCart className="h-[22px] w-[22px]" strokeWidth={1.8} />
              {cartCount > 0 ? (
                <i className="absolute right-0 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-[9px] bg-[#3F7D1F] px-1 text-[11px] font-bold not-italic text-white">
                  {cartCount}
                </i>
              ) : null}
            </Link>

            <Link
              href={portalHref}
              aria-label={userName ? `Account (${userName})` : "Sign In"}
              title={
                userName
                  ? `${userName} (${userRole})`
                  : "Sign In / Account"
              }
              className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#E8B98A] to-[#7FA66A] text-white shadow-xs transition-transform hover:scale-105"
            >
              {userName ? (
                <span className="text-xs font-bold uppercase">
                  {userName.slice(0, 2)}
                </span>
              ) : (
                <User className="h-5 w-5" strokeWidth={1.9} />
              )}
            </Link>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen ? (
          <div className="border-t border-[#DDE8D2] bg-white px-4 py-4 lg:hidden">
            <div className="mb-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openPincodeModal();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#BBC9AE] bg-[#EEF4E8] px-3.5 py-1.5 text-xs font-semibold text-[#17210F] cursor-pointer"
              >
                <MapPin className="h-3.5 w-3.5 text-[#3F7D1F]" />
                {pincode ? `Delhi NCR Pin: ${pincode}` : "Check Delhi NCR Pincode"}
              </button>
            </div>
            <ul className="grid grid-cols-2 gap-2 text-sm font-semibold">
              <li>
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl px-3 py-2 text-[#17210F] hover:bg-[#EEF4E8]"
                >
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/plants"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl px-3 py-2 text-[#44543A] hover:bg-[#EEF4E8]"
                >
                  Products
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl px-3 py-2 text-[#44543A] hover:bg-[#EEF4E8]"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/plant-care"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl px-3 py-2 text-[#44543A] hover:bg-[#EEF4E8]"
                >
                  Blogs
                </Link>
              </li>
              <li>
                <Link
                  href="/partner-with-us"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl px-3 py-2 text-[#3F7D1F] hover:bg-[#EEF4E8]"
                >
                  Partner With Us
                </Link>
              </li>
              <li>
                <Link
                  href="/bulk-orders"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-xl px-3 py-2 text-[#44543A] hover:bg-[#EEF4E8]"
                >
                  Bulk Orders
                </Link>
              </li>
            </ul>
          </div>
        ) : null}
      </header>

      {/* Cozy Greenery Mobile Floating Pill Navigation */}
      <div className="fixed inset-x-4 bottom-3 z-40 flex gap-2 lg:hidden">
        <Link
          href="/plants"
          className="flex h-16 flex-1 items-center gap-2.5 rounded-[32px] bg-[#1C1C1C] p-1.5 text-sm font-medium text-white shadow-lg"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#3F7D1F]">
            <Sprout className="h-5 w-5" />
          </span>
          <span>Explore</span>
        </Link>
        <div className="flex h-16 w-[184px] items-center justify-around rounded-[32px] bg-[#1C1C1C] px-2 text-white shadow-lg">
          <Link
            href="/account/wishlist"
            aria-label="Saved"
            className="relative flex h-11 w-11 items-center justify-center"
          >
            <Heart className="h-5 w-5" />
            {wishlistProductIds.length > 0 ? (
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#7BE05A]" />
            ) : null}
          </Link>
          <Link
            href="/cart"
            aria-label="Cart"
            className="relative flex h-11 w-11 items-center justify-center"
          >
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 ? (
              <span className="absolute right-0.5 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#3F7D1F] px-1 text-[10px] font-bold">
                {cartCount}
              </span>
            ) : null}
          </Link>
          <Link
            href={portalHref}
            aria-label="Profile"
            className="flex h-11 w-11 items-center justify-center"
          >
            <User className="h-5 w-5" />
          </Link>
        </div>
      </div>

      {/* Search Modal */}
      <Modal
        open={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        title="Search Cozy Greenery"
        description="Find indoor plants, flowering shrubs, planters, and soil kits."
      >
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="flex-1">
            <Input
              autoFocus
              placeholder="e.g. Monstera, Rubber Plant, Jade..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button type="submit" variant="secondary">
            Search
          </Button>
        </form>
      </Modal>

      {/* Delhi NCR Pincode Checker Modal */}
      <Modal
        open={pincodeModalOpen}
        onClose={() => setPincodeModalOpen(false)}
        title="Check Delhi NCR Delivery Availability"
        description="Only active, verified Delhi NCR pincodes are serviceable."
      >
        <form onSubmit={handlePinSubmit} className="space-y-4">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Input
                label="6-digit Pincode"
                placeholder="e.g. 110017 or 122002"
                value={pinInput}
                maxLength={6}
                onChange={(e) =>
                  setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
              />
            </div>
            <Button
              type="submit"
              variant="secondary"
              loading={checkingPincode}
              disabled={pinInput.length !== 6}
            >
              Verify
            </Button>
          </div>

          {serviceability ? (
            <div
              className={`rounded-2xl border p-3.5 text-sm ${
                serviceability.serviceable
                  ? "border-[#C3E3CF] bg-[#F1F7EC] text-[#17210F]"
                  : "border-[#F3C5C5] bg-[#FCECEC] text-[#17210F]"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {serviceability.serviceable ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3F7D1F]" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C83E3E]" />
                )}
                <div>
                  <p className="font-semibold">{serviceability.message}</p>
                  {serviceability.serviceable ? (
                    <p className="mt-1 text-xs text-[#44543A]">
                      Zone: {serviceability.zoneName} • Estimated delivery:{" "}
                      {serviceability.estimatedDays} day(s) • Delivery fee:{" "}
                      {serviceability.deliveryFee === 0
                        ? "Free"
                        : `₹${serviceability.deliveryFee}`}{" "}
                      {serviceability.codEnabled
                        ? "• COD eligible"
                        : "• Online payment only"}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}

          <div className="rounded-2xl bg-[#EEF4E8] p-3 text-xs text-[#44543A]">
            <p className="font-semibold text-[#17210F]">
              Sample serviceable Delhi NCR pincodes:
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {["110017", "110001", "122002", "201301", "201014"].map(
                (sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setPinInput(sample);
                      void checkPincode(sample);
                    }}
                    className="rounded-full border border-[#BBC9AE] bg-white px-2.5 py-0.5 font-mono text-[#17210F] hover:bg-[#D6F0BF] cursor-pointer"
                  >
                    {sample}
                  </button>
                )
              )}
            </div>
          </div>
        </form>
      </Modal>
    </>
  );
}
