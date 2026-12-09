import { ensureDbReady } from "@/lib/db/prisma";
import { requireApprovedPartner } from "@/lib/auth/guards";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDateIN, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PartnerSettlementsPage() {
  const { partnerId } = await requireApprovedPartner();
  const db = await ensureDbReady();

  const [settlements, commissions] = await Promise.all([
    db.partnerSettlement.findMany({
      where: { partnerId },
      orderBy: { createdAt: "desc" },
    }),
    db.partnerCommission.findMany({
      where: { partnerId },
      include: {
        order: { select: { orderNumber: true } },
        fulfilment: { select: { fulfilmentCode: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#173D2B]">
          Commissions &amp; Settlement History
        </h1>
        <p className="text-sm text-[#777F75]">
          Exact gross order values, marketplace commission deductions, and UTR
          payout records.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Settlement Payouts</CardTitle>
        </CardHeader>
        <CardContent>
          {settlements.length === 0 ? (
            <p className="text-sm text-[#777F75]">
              No settlement batches processed yet.
            </p>
          ) : (
            <div className="divide-y divide-[#E5E9E1] text-sm">
              {settlements.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-semibold text-[#173D2B]">
                      {s.settlementRef}
                    </p>
                    <p className="text-xs text-[#777F75]">
                      {formatDateIN(s.createdAt)} • UTR:{" "}
                      {s.utrNumber ?? "Pending"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={s.status === "PAID" ? "success" : "accent"}>
                      {s.status}
                    </Badge>
                    <span className="font-bold text-[#173D2B]">
                      {formatINR(s.netPayable.toString())}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Order Commission Ledger</CardTitle>
        </CardHeader>
        <CardContent>
          {commissions.length === 0 ? (
            <p className="text-sm text-[#777F75]">
              Commissions are recorded once partner fulfilments are marked
              delivered.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5E9E1] text-[#777F75]">
                  <tr>
                    <th className="py-2">Fulfilment</th>
                    <th className="py-2">Gross</th>
                    <th className="py-2">Commission</th>
                    <th className="py-2">Net Payable</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E9E1]">
                  {commissions.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2.5 font-medium">
                        {c.fulfilment.fulfilmentCode} ({c.order.orderNumber})
                      </td>
                      <td className="py-2.5">
                        {formatINR(c.grossAmount.toString())}
                      </td>
                      <td className="py-2.5 text-[#C83E3E]">
                        −{formatINR(c.commissionAmount.toString())} (
                        {c.commissionPct.toString()}%)
                      </td>
                      <td className="py-2.5 font-semibold text-[#173D2B]">
                        {formatINR(c.netPayable.toString())}
                      </td>
                      <td className="py-2.5">
                        <Badge variant="sage">{c.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
