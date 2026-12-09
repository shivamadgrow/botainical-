import { ensureDbReady } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminInventoryClient } from "@/components/admin/admin-inventory-client";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  await requireAdmin();
  const db = await ensureDbReady();

  const inventories = await db.inventory.findMany({
    include: {
      variant: { include: { product: true } },
      partner: { select: { businessName: true } },
    },
    orderBy: [{ sourceType: "asc" }, { updatedAt: "desc" }],
  });

  return (
    <AdminInventoryClient
      rows={inventories.map((i) => ({
        id: i.id,
        variantId: i.variantId,
        productName: i.variant.product.name,
        variantName: i.variant.name,
        sku: i.variant.sku,
        sourceType: i.sourceType,
        sourceName:
          i.sourceType === "OWN"
            ? "OWN Flagship Nursery"
            : i.partner?.businessName ?? "Partner",
        availableQty: i.availableQty,
        reservedQty: i.reservedQty,
        sellingPrice: Number(i.sellingPrice.toString()),
        isActive: i.isActive,
      }))}
    />
  );
}
