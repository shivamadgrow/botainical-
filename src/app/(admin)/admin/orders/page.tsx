import { ensureDbReady } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminOrdersClient } from "@/components/admin/admin-orders-client";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  await requireAdmin();
  const db = await ensureDbReady();

  const orders = await db.order.findMany({
    include: {
      user: { include: { profile: true } },
      fulfilments: {
        include: { partner: { select: { businessName: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AdminOrdersClient
      orders={orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerEmail: o.user.email,
        customerName: o.user.profile?.fullName ?? o.user.email,
        pincode: o.pincode,
        status: o.status,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        totalAmount: Number(o.totalAmount.toString()),
        createdAt: o.createdAt.toISOString(),
        fulfilments: o.fulfilments.map((f) => ({
          id: f.id,
          fulfilmentCode: f.fulfilmentCode,
          sourceType: f.sourceType,
          sourceName:
            f.sourceType === "OWN"
              ? "OWN Flagship"
              : f.partner?.businessName ?? "Partner",
          status: f.status,
        })),
      }))}
    />
  );
}
