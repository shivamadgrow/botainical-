import { ensureDbReady } from "@/lib/db/prisma";
import { requireApprovedPartner } from "@/lib/auth/guards";
import { PartnerPincodesClient } from "@/components/partner/partner-pincodes-client";

export const dynamic = "force-dynamic";

export default async function PartnerPincodesPage() {
  const { partnerId } = await requireApprovedPartner();
  const db = await ensureDbReady();

  const [pincodes, mappings] = await Promise.all([
    db.pincode.findMany({
      where: { isActive: true },
      orderBy: { code: "asc" },
    }),
    db.partnerServicePincode.findMany({
      where: { partnerId },
    }),
  ]);

  const mapByPin = new Map(mappings.map((m) => [m.pincodeId, m]));

  return (
    <PartnerPincodesClient
      rows={pincodes.map((p) => {
        const m = mapByPin.get(p.id);
        return {
          pincodeId: p.id,
          code: p.code,
          areaName: p.areaName,
          city: p.city,
          mapped: Boolean(m),
          isActive: m?.isActive ?? false,
          deliveryFee: m ? Number(m.deliveryFee.toString()) : 59,
          estimatedDays: m?.estimatedDays ?? 2,
        };
      })}
    />
  );
}
