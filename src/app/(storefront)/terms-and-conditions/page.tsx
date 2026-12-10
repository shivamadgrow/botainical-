import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Marketplace terms for customers and partner nurseries.",
  alternates: { canonical: "/terms-and-conditions" },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-12 text-sm leading-relaxed text-[#202820] sm:px-6">
      <h1 className="font-display text-3xl font-semibold text-[#173D2B]">
        Terms &amp; Conditions
      </h1>
      <p className="text-[#777F75]">
        By accessing Botanic Home Delhi NCR, you agree to provide accurate delivery
        pincodes and contact information. Live plants are natural specimens;
        height and leaf count may vary slightly within the stated variant
        range.
      </p>
      <h2 className="font-serif text-xl font-semibold text-[#173D2B]">
        Order Confirmation &amp; Pricing
      </h2>
      <p>
        All product prices, taxes, delivery charges, coupon discounts, and
        inventory availability are validated server-side before an order is
        confirmed.
      </p>
    </div>
  );
}
