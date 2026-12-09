import { ensureDbReady } from "@/lib/db/prisma";
import { requireApprovedPartner } from "@/lib/auth/guards";
import { PartnerInventoryClient } from "@/components/partner/partner-inventory-client";

export const dynamic = "force-dynamic";

export default async function PartnerInventoryPage() {
  const { partnerId } = await requireApprovedPartner();
  const db = await ensureDbReady();

  const [inventories, variants] = await Promise.all([
    db.inventory.findMany({
      where: { sourceType: "PARTNER", partnerId },
      include: { variant: { include: { product: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    db.productVariant.findMany({
      where: { isActive: true, deletedAt: null, product: { isPublished: true } },
      include: { product: true },
      orderBy: { sku: "asc" },
    }),
  ]);

  return (
    <PartnerInventoryClient
      inventories={inventories.map((i) => ({
        id: i.id,
        variantId: i.variantId,
        productName: i.variant.product.name,
        variantName: i.variant.name,
        sku: i.variant.sku,
        availableQty: i.availableQty,
        reservedQty: i.reservedQty,
        sellingPrice: Number(i.sellingPrice.toString()),
        isActive: i.isActive,
      }))}
      catalogVariants={variants.map((v) => ({
        variantId: v.id,
        label: `${v.product.name} — ${v.name} (${v.sku})`,
        defaultPrice: Number(v.sellingPrice.toString()),
      }))}
    />
  );
}
