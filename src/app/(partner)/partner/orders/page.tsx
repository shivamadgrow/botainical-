import { ensureDbReady } from "@/lib/db/prisma";
import { requireApprovedPartner } from "@/lib/auth/guards";
import { PartnerOrdersClient } from "@/components/partner/partner-orders-client";

export const dynamic = "force-dynamic";

export default async function PartnerOrdersPage() {
  const { partnerId } = await requireApprovedPartner();
  const db = await ensureDbReady();

  const rows = await db.fulfilment.findMany({
    where: { partnerId },
    include: {
      order: { select: { orderNumber: true, pincode: true } },
      items: { include: { orderItem: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const serialized = rows.map((f) => ({
    id: f.id,
    fulfilmentCode: f.fulfilmentCode,
    status: f.status,
    subtotal: f.subtotal.toString(),
    pincode: f.order.pincode,
    orderNumber: f.order.orderNumber,
    createdAt: f.createdAt.toISOString(),
    trackingNote: f.trackingNote,
    items: f.items.map((item) => ({
      id: item.id,
      productName: item.orderItem.productName,
      variantName: item.orderItem.variantName,
      quantity: item.quantity,
      lineTotal: item.lineTotal.toString(),
    })),
  }));

  return <PartnerOrdersClient fulfilments={serialized} />;
}
