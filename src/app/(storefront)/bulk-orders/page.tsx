import type { Metadata } from "next";
import Link from "next/link";
import { Building2, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Corporate & Bulk Orders",
  description:
    "Office plants, event gifting, and bulk nursery supply across Delhi, Gurugram, and Noida with GST invoicing.",
  alternates: { canonical: "/bulk-orders" },
};

export default function BulkOrdersPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-[#E5E9E1] bg-[#F4F0E6] p-8 sm:p-10">
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#173D2B] text-white">
          <Building2 className="h-5 w-5" />
        </div>
        <h1 className="mt-4 font-display text-3xl font-semibold text-[#173D2B] sm:text-4xl">
          Corporate Gifting &amp; Bulk Nursery Supply
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#202820]/85">
          From 25 potted desk succulents for onboarding kits in Cyber City to
          200+ air-purifying floor plants for Noida campuses, we coordinate
          supply across our own flagship nursery and vetted NCR partner
          nurseries.
        </p>

        <ul className="mt-6 grid gap-3 text-sm text-[#202820] sm:grid-cols-2">
          <li className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#2E7D4F]" />
            GST-compliant corporate invoicing
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#2E7D4F]" />
            Custom brand sleeves &amp; care cards
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#2E7D4F]" />
            Dedicated Delhi NCR van scheduling
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#2E7D4F]" />
            On-site placement guidance
          </li>
        </ul>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/contact"
            className="inline-flex h-11 items-center rounded-md bg-[#173D2B] px-6 text-sm font-semibold text-white hover:bg-[#356B45]"
          >
            Contact Corporate Desk
          </Link>
          <Link
            href="/plants"
            className="inline-flex h-11 items-center rounded-md border border-[#E5E9E1] bg-white px-6 text-sm font-medium text-[#173D2B] hover:bg-[#EDF3E9]"
          >
            Preview Retail Catalog
          </Link>
        </div>
      </div>
    </div>
  );
}
