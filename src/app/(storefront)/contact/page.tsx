import type { Metadata } from "next";
import { Mail, MapPin, Phone, Clock } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Reach Botanic Home Delhi NCR customer support, bulk orders, or nursery partnerships.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-semibold text-[#173D2B] sm:text-4xl">
        Contact Botanic Home Delhi NCR
      </h1>
      <p className="mt-2 text-sm text-[#777F75]">
        Questions about an order, plant care, corporate gifting, or nursery
        partnerships? Reach our Delhi NCR operations team directly.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-[#E5E9E1] bg-white p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#173D2B]">
            Flagship Nursery &amp; Support Desk
          </h2>
          <div className="space-y-3 text-sm text-[#202820]">
            <p className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#356B45]" />
              <span>
                Botanic Home Botanicals, Khasra 412, Chhatarpur Main Nursery Road,
                New Delhi — 110074
              </span>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-[#356B45]" />
              <span>care@vanaurancr.in</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-[#356B45]" />
              <span>+91 11 4000 8120</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0 text-[#356B45]" />
              <span>Monday – Saturday, 9:00 AM to 6:00 PM IST</span>
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-[#E5E9E1] bg-[#F4F0E6]/65 p-6 space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#173D2B]">
            Order Issue or Transit Damage?
          </h2>
          <p className="text-sm text-[#777F75]">
            Please email <strong className="text-[#202820]">care@vanaurancr.in</strong>{" "}
            with your order number (e.g. VAN-2026-XXXX) and clear unboxing
            photographs within 24 hours of delivery so our team can arrange a
            replacement or refund.
          </p>
        </div>
      </div>
    </div>
  );
}
