import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Botanic Home protects customer and partner data.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-12 text-sm leading-relaxed text-[#202820] sm:px-6">
      <h1 className="font-display text-3xl font-semibold text-[#173D2B]">
        Privacy Policy
      </h1>
      <p className="text-[#777F75]">
        We collect only the customer and nursery partner data needed to verify
        Delhi NCR delivery pincodes, process Razorpay payments securely, and
        coordinate order fulfilment.
      </p>
      <h2 className="font-serif text-xl font-semibold text-[#173D2B]">
        Data Isolation &amp; Partner Access
      </h2>
      <p>
        Partner nurseries only receive the fulfilment details required to
        prepare and deliver their assigned sub-orders. Partner verification
        documents and bank settlement records are stored privately and never
        shared publicly.
      </p>
    </div>
  );
}
