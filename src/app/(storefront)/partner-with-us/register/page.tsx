import type { Metadata } from "next";
import { ensureDbReady } from "@/lib/db/prisma";
import { PartnerRegisterForm } from "@/components/partner/partner-register-form";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Register Your Nursery",
  description:
    "Apply to become a verified partner nursery on Botanic Home Delhi NCR.",
  alternates: { canonical: "/partner-with-us/register" },
};

export default async function PartnerRegisterPage() {
  const db = await ensureDbReady();
  const pincodes = await db.pincode.findMany({
    where: { isActive: true },
    orderBy: { code: "asc" },
    select: { code: true, areaName: true, city: true },
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#356B45]">
          Partner Onboarding
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[#173D2B] sm:text-4xl">
          Nursery Partner Registration
        </h1>
        <p className="mt-2 text-sm text-[#777F75]">
          Applications are reviewed by our Delhi NCR operations team before
          your inventory goes live.
        </p>
      </div>
      <PartnerRegisterForm availablePincodes={pincodes} />
    </div>
  );
}
