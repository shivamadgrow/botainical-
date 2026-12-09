import { ensureDbReady } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminPincodesClient } from "@/components/admin/admin-pincodes-client";

export const dynamic = "force-dynamic";

export default async function AdminPincodesPage() {
  await requireAdmin();
  const db = await ensureDbReady();

  const [zones, pincodes] = await Promise.all([
    db.deliveryZone.findMany({ orderBy: { name: "asc" } }),
    db.pincode.findMany({ include: { zone: true }, orderBy: { code: "asc" } }),
  ]);

  return (
    <AdminPincodesClient
      zones={zones.map((z) => ({
        id: z.id,
        name: z.name,
        city: z.city,
        baseDeliveryFee: Number(z.baseDeliveryFee.toString()),
        freeDeliveryAbove: Number(z.freeDeliveryAbove.toString()),
        estimatedDays: z.estimatedDays,
        codEnabled: z.codEnabled,
        ownNurserySupported: z.ownNurserySupported,
        isActive: z.isActive,
      }))}
      pincodes={pincodes.map((p) => ({
        id: p.id,
        code: p.code,
        areaName: p.areaName,
        city: p.city,
        state: p.state,
        zoneName: p.zone.name,
        isActive: p.isActive,
        codEnabled: p.codEnabled,
      }))}
    />
  );
}
