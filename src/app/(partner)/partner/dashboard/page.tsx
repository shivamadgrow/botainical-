import Link from "next/link";
import { ensureDbReady } from "@/lib/db/prisma";
import { requireApprovedPartner } from "@/lib/auth/guards";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDateIN, formatINR } from "@/lib/utils";
import { toPaise, fromPaiseNumber } from "@/lib/utils/money";

export const dynamic = "force-dynamic";

export default async function PartnerDashboardPage() {
  const { user, partnerId } = await requireApprovedPartner();
  const db = await ensureDbReady();

  const [fulfilments, commissions, notifications, lowStockCount] =
    await Promise.all([
      db.fulfilment.findMany({
        where: { partnerId },
        include: {
          order: { select: { orderNumber: true, pincode: true, createdAt: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      db.partnerCommission.findMany({
        where: { partnerId },
      }),
      db.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      db.inventory.count({
        where: {
          partnerId,
          sourceType: "PARTNER",
          availableQty: { lte: 5 },
        },
      }),
    ]);

  const totalOrders = fulfilments.length;
  const pendingOrders = fulfilments.filter((f) =>
    ["PENDING_PARTNER_ACCEPTANCE", "ACCEPTED", "PREPARING", "READY_FOR_DISPATCH", "DISPATCHED"].includes(
      f.status
    )
  ).length;
  const completedOrders = fulfilments.filter(
    (f) => f.status === "DELIVERED"
  ).length;

  let grossPaise = 0;
  let commissionPaise = 0;
  let pendingSettlementPaise = 0;
  for (const c of commissions) {
    if (c.status === "REVERSED") continue;
    grossPaise += toPaise(c.grossAmount);
    commissionPaise += toPaise(c.commissionAmount);
    if (c.status === "ELIGIBLE" && !c.settlementId) {
      pendingSettlementPaise += toPaise(c.netPayable);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#173D2B]">
          Partner Nursery Overview
        </h1>
        <p className="mt-1 text-sm text-[#777F75]">
          Isolated view of your nursery orders, stock levels, commissions, and
          payouts.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wider text-[#777F75]">
              Total Orders
            </p>
            <p className="mt-1 font-serif text-2xl font-bold text-[#173D2B]">
              {totalOrders}
            </p>
            <p className="mt-1 text-xs text-[#777F75]">
              {pendingOrders} active • {completedOrders} delivered
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wider text-[#777F75]">
              Delivered Gross Revenue
            </p>
            <p className="mt-1 font-serif text-2xl font-bold text-[#173D2B]">
              {formatINR(fromPaiseNumber(grossPaise))}
            </p>
            <p className="mt-1 text-xs text-[#777F75]">
              Commission deducted: {formatINR(fromPaiseNumber(commissionPaise))}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <p className="text-xs uppercase tracking-wider text-[#777F75]">
              Expected Settlement
            </p>
            <p className="mt-1 font-serif text-2xl font-bold text-[#2E7D4F]">
              {formatINR(fromPaiseNumber(pendingSettlementPaise))}
            </p>
            <p className="mt-1 text-xs text-[#777F75]">
              Low stock SKUs: {lowStockCount}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Fulfilments</CardTitle>
            <Link
              href="/partner/orders"
              className="text-xs font-semibold text-[#356B45] hover:underline"
            >
              Manage orders →
            </Link>
          </CardHeader>
          <CardContent>
            {fulfilments.length === 0 ? (
              <p className="text-sm text-[#777F75]">
                No orders assigned to your nursery yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E5E9E1] text-sm">
                {fulfilments.slice(0, 5).map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between py-2.5"
                  >
                    <div>
                      <p className="font-semibold text-[#173D2B]">
                        {f.fulfilmentCode}
                      </p>
                      <p className="text-xs text-[#777F75]">
                        Pincode {f.order.pincode} • {formatDateIN(f.createdAt)}
                      </p>
                    </div>
                    <Badge variant="sage">{f.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Notifications</CardTitle>
          </CardHeader>
          <CardContent>
            {notifications.length === 0 ? (
              <p className="text-sm text-[#777F75]">No notifications yet.</p>
            ) : (
              <div className="space-y-3 text-xs">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-md border border-[#E5E9E1] p-3"
                  >
                    <p className="font-semibold text-[#173D2B]">
                      {n.subject ?? n.templateKey}
                    </p>
                    <p className="mt-0.5 text-[#777F75]">{n.body}</p>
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
