import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shipping & Delivery Policy",
  description: "Delhi NCR pincode-controlled nursery delivery policy.",
  alternates: { canonical: "/shipping-policy" },
};

export default function ShippingPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-12 text-sm leading-relaxed text-[#202820] sm:px-6">
      <h1 className="font-display text-3xl font-semibold text-[#173D2B]">
        Shipping &amp; Delivery Policy
      </h1>
      <p className="text-[#777F75]">
        Botanic Home currently delivers exclusively to verified, active pincodes
        within Delhi NCR (New Delhi, Gurugram, Noida, Ghaziabad, and
        Faridabad zones configured by our operations team).
      </p>
      <h2 className="font-serif text-xl font-semibold text-[#173D2B]">
        1. Pincode Verification
      </h2>
      <p>
        Delivery availability, transit duration, shipping fees, and Cash on
        Delivery (COD) eligibility depend on your destination pincode and are
        verified live before checkout.
      </p>
      <h2 className="font-serif text-xl font-semibold text-[#173D2B]">
        2. Multi-Source Fulfilment
      </h2>
      <p>
        Items fulfilled by our flagship Chhatarpur nursery and items fulfilled
        by a local approved partner nursery may arrive in separate deliveries.
        Checkout clearly discloses every fulfilment group before payment.
      </p>
    </div>
  );
}
