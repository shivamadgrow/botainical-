import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Replacement & Refund Policy",
  description: "Live plant transit damage replacement and refund rules.",
  alternates: { canonical: "/return-refund-policy" },
};

export default function ReturnRefundPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-12 text-sm leading-relaxed text-[#202820] sm:px-6">
      <h1 className="font-display text-3xl font-semibold text-[#173D2B]">
        Replacement &amp; Refund Policy
      </h1>
      <p className="text-[#777F75]">
        Live plants and ceramic/terracotta planters are inspected prior to
        dispatch. If your order arrives damaged in transit, we make it right.
      </p>
      <h2 className="font-serif text-xl font-semibold text-[#173D2B]">
        1. 24-Hour Damage Reporting Window
      </h2>
      <p>
        Please submit unboxing photos within 24 hours of delivery via your
        account order page or care@vanaurancr.in. Verified transit damage is
        eligible for a free replacement or full refund.
      </p>
      <h2 className="font-serif text-xl font-semibold text-[#173D2B]">
        2. Refund Processing
      </h2>
      <p>
        Approved refunds for prepaid Razorpay orders are initiated back to the
        original payment instrument within 5–7 business days.
      </p>
    </div>
  );
}
