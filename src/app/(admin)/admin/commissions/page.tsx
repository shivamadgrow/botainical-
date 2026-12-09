import { ensureDbReady } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminCommissionsClient } from "@/components/admin/admin-commissions-client";
import { fromPaiseNumber, toPaise } from "@/lib/utils/money";

export const dynamic = "force-dynamic";

export default async function AdminCommissionsPage() {
  await requireAdmin();
  const db = await ensureDbReady();

  const [rules, eligibleCommissions, settlements] = await Promise.all([
    db.commissionRule.findMany({
      include: {
        partner: { select: { businessName: true } },
        category: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.partnerCommission.findMany({
      where: { status: "ELIGIBLE", settlementId: null },
      include: { partner: { select: { id: true, businessName: true } } },
    }),
    db.partnerSettlement.findMany({
      include: { partner: { select: { businessName: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const byPartner = new Map<
    string,
    { partnerId: string; businessName: string; eligibleCount: number; netPaise: number }
  >();
  for (const c of eligibleCommissions) {
    const entry = byPartner.get(c.partnerId) ?? {
      partnerId: c.partnerId,
      businessName: c.partner.businessName,
      eligibleCount: 0,
      netPaise: 0,
    };
    entry.eligibleCount += 1;
    entry.netPaise += toPaise(c.netPayable);
    byPartner.set(c.partnerId, entry);
  }

  return (
    <AdminCommissionsClient
      rules={rules.map((r) => ({
        id: r.id,
        name: r.name,
        commissionPct: r.commissionPct.toString(),
        isDefault: r.isDefault,
        partnerName: r.partner?.businessName ?? null,
        categoryName: r.category?.name ?? null,
      }))}
      unsettledPartners={Array.from(byPartner.values()).map((p) => ({
        partnerId: p.partnerId,
        businessName: p.businessName,
        eligibleCount: p.eligibleCount,
        netPayable: fromPaiseNumber(p.netPaise),
      }))}
      settlements={settlements.map((s) => ({
        id: s.id,
        settlementRef: s.settlementRef,
        partnerName: s.partner.businessName,
        grossTotal: Number(s.grossTotal.toString()),
        commissionTotal: Number(s.commissionTotal.toString()),
        netPayable: Number(s.netPayable.toString()),
        status: s.status,
        utrNumber: s.utrNumber,
        createdAt: s.createdAt.toISOString(),
      }))}
    />
  );
}
