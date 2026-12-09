import Link from "next/link";
import { ensureDbReady } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/guards";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDateIN, formatINR } from "@/lib/utils";
import { fromPaiseNumber, toPaise } from "@/lib/utils/money";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requireAdmin();
  const db = await ensureDbReady();

  const [
    orders,
    fulfilments,
    partners,
    lowStockRows,
    commissions,
    recentAudits,
  ] = await Promise.all([
    db.order.findMany({ orderBy: { createdAt: "desc" } }),
    db.fulfilment.findMany(),
    db.partner.findMany({ where: { deletedAt: null } }),
    db.inventory.findMany({
      where: { availableQty: { lte: 5 }, isActive: true },
      include: {
        variant: { include: { product: true } },
        partner: { select: { businessName: true } },
      },
      take: 8,
    }),
    db.partnerCommission.findMany({ where: { status: { not: "REVERSED" } } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
  ]);

  const totalOrders = orders.length;
  const pendingOrders = orders.filter((o) =>
    ["PENDING_PAYMENT", "CONFIRMED", "PARTIALLY_ALLOCATED", "IN_FULFILMENT", "OUT_FOR_DELIVERY"].includes(
      o.status
    )
  ).length;
  const completedOrders = orders.filter((o) => o.status === "DELIVERED").length;
  const cancelledOrders = orders.filter((o) =>
    ["CANCELLED", "REFUNDED", "PAYMENT_FAILED"].includes(o.status)
  ).length;

  let totalSalesPaise = 0;
  for (const o of orders) {
    if (["CONFIRMED", "IN_FULFILMENT", "OUT_FOR_DELIVERY", "DELIVERED"].includes(o.status)) {
      totalSalesPaise += toPaise(o.totalAmount);
    }
  }

  let ownSalesPaise = 0;
  let partnerSalesPaise = 0;
  for (const f of fulfilments) {
    if (["REJECTED", "CANCELLED"].includes(f.status)) continue;
    if (f.sourceType === "OWN") ownSalesPaise += toPaise(f.subtotal);
    else partnerSalesPaise += toPaise(f.subtotal);
  }

  let commissionEarnedPaise = 0;
  for (const c of commissions) {
    commissionEarnedPaise += toPaise(c.commissionAmount);
  }

  const activePartners = partners.filter((p) => p.status === "APPROVED").length;
  const pendingPartners = partners.filter((p) => p.status === "PENDING").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#173D2B]">
          Delhi NCR Marketplace Overview
        </h1>
        <p className="mt-1 text-sm text-[#777F75]">
          Real-time sales, separated OWN vs PARTNER fulfilment volume, partner
          applications, and low-stock monitoring.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wider text-[#777F75]">
              Total Confirmed Sales
            </p>
            <p className="mt-1 font-serif text-2xl font-bold text-[#173D2B]">
              {formatINR(fromPaiseNumber(totalSalesPaise))}
            </p>
            <p className="mt-1 text-xs text-[#777F75]">
              {totalOrders} total orders ({completedOrders} delivered)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wider text-[#777F75]">
              Own vs Partner Sales
            </p>
            <p className="mt-1 font-serif text-xl font-bold text-[#173D2B]">
              {formatINR(fromPaiseNumber(ownSalesPaise))} /{" "}
              {formatINR(fromPaiseNumber(partnerSalesPaise))}
            </p>
            <p className="mt-1 text-xs text-[#777F75]">
              Commission earned: {formatINR(fromPaiseNumber(commissionEarnedPaise))}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wider text-[#777F75]">
              Active / Pending Orders
            </p>
            <p className="mt-1 font-serif text-2xl font-bold text-[#173D2B]">
              {pendingOrders}
            </p>
            <p className="mt-1 text-xs text-[#777F75]">
              {cancelledOrders} cancelled / failed / refunded
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wider text-[#777F75]">
              Partner Network
            </p>
            <p className="mt-1 font-serif text-2xl font-bold text-[#173D2B]">
              {activePartners} Approved
            </p>
            <p className="mt-1 text-xs text-[#9A5316]">
              {pendingPartners} pending application(s)
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">
              Low-Stock Alerts ({lowStockRows.length})
            </CardTitle>
            <Link
              href="/admin/inventory"
              className="text-xs font-semibold text-[#356B45] hover:underline"
            >
              Manage inventory →
            </Link>
          </CardHeader>
          <CardContent>
            {lowStockRows.length === 0 ? (
              <p className="text-sm text-[#777F75]">
                All active inventory SKUs are above threshold.
              </p>
            ) : (
              <div className="divide-y divide-[#E5E9E1] text-xs">
                {lowStockRows.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between py-2.5"
                  >
                    <div>
                      <p className="font-semibold text-[#202820]">
                        {inv.variant.product.name} ({inv.variant.name})
                      </p>
                      <p className="text-[#777F75]">
                        {inv.sourceType === "OWN"
                          ? "OWN Nursery"
                          : inv.partner?.businessName ?? "Partner"}
                      </p>
                    </div>
                    <Badge variant="danger">{inv.availableQty} left</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Admin Audit Log</CardTitle>
          </CardHeader>
          <CardContent>
            {recentAudits.length === 0 ? (
              <p className="text-sm text-[#777F75]">
                No sensitive admin mutations logged yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E5E9E1] text-xs">
                {recentAudits.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between py-2.5"
                  >
                    <div>
                      <p className="font-semibold text-[#173D2B]">
                        {log.action}
                      </p>
                      <p className="text-[#777F75]">
                        {log.entityType} • {log.entityId}
                      </p>
                    </div>
                    <span className="text-[#777F75]">
                      {formatDateIN(log.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
