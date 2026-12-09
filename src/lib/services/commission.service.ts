import { Prisma, PrismaClient } from "@prisma/client";
import { computePercentOfPaise, fromPaise, toPaise } from "@/lib/utils/money";
import { recordAuditLog } from "./audit.service";
import { notificationService } from "./notification.service";

export async function resolveCommissionPct(
  tx: Prisma.TransactionClient | PrismaClient,
  args: { partnerId: string; categoryId?: string | null }
): Promise<number> {
  const partner = await tx.partner.findUnique({
    where: { id: args.partnerId },
    select: { commissionOverridePct: true },
  });
  if (partner?.commissionOverridePct !== null && partner?.commissionOverridePct !== undefined) {
    return Number(partner.commissionOverridePct.toString());
  }

  const rules = await tx.commissionRule.findMany({
    where: { isActive: true },
  });

  if (args.categoryId) {
    const exact = rules.find(
      (r) => r.partnerId === args.partnerId && r.categoryId === args.categoryId
    );
    if (exact) return Number(exact.commissionPct.toString());
  }

  const partnerRule = rules.find(
    (r) => r.partnerId === args.partnerId && !r.categoryId
  );
  if (partnerRule) return Number(partnerRule.commissionPct.toString());

  if (args.categoryId) {
    const catRule = rules.find(
      (r) => !r.partnerId && r.categoryId === args.categoryId
    );
    if (catRule) return Number(catRule.commissionPct.toString());
  }

  const defaultRule = rules.find((r) => r.isDefault);
  return defaultRule ? Number(defaultRule.commissionPct.toString()) : 15;
}

export async function recordPartnerCommissionForFulfilmentTx(
  tx: Prisma.TransactionClient,
  fulfilmentId: string
) {
  const existing = await tx.partnerCommission.findUnique({
    where: { fulfilmentId },
  });
  if (existing) return existing;

  const fulfilment = await tx.fulfilment.findUnique({
    where: { id: fulfilmentId },
    include: {
      items: {
        include: {
          variant: { include: { product: { select: { categoryId: true } } } },
        },
      },
    },
  });

  if (!fulfilment || fulfilment.sourceType !== "PARTNER" || !fulfilment.partnerId) {
    return null;
  }

  const primaryCategoryId =
    fulfilment.items[0]?.variant.product.categoryId ?? null;
  const pct = await resolveCommissionPct(tx, {
    partnerId: fulfilment.partnerId,
    categoryId: primaryCategoryId,
  });

  const grossPaise = toPaise(fulfilment.subtotal);
  const commissionPaise = computePercentOfPaise(grossPaise, pct);
  const netPayablePaise = grossPaise - commissionPaise;

  return tx.partnerCommission.create({
    data: {
      partnerId: fulfilment.partnerId,
      fulfilmentId: fulfilment.id,
      orderId: fulfilment.orderId,
      grossAmount: fromPaise(grossPaise),
      commissionPct: pct.toFixed(2),
      commissionAmount: fromPaise(commissionPaise),
      netPayable: fromPaise(netPayablePaise),
      status: "ELIGIBLE",
    },
  });
}

export async function createPartnerSettlement(
  db: PrismaClient,
  args: {
    partnerId: string;
    adminUserId: string;
    utrNumber?: string;
    notes?: string;
    markPaid?: boolean;
  }
) {
  const result = await db.$transaction(async (tx) => {
    const eligible = await tx.partnerCommission.findMany({
      where: {
        partnerId: args.partnerId,
        status: "ELIGIBLE",
        settlementId: null,
      },
      orderBy: { createdAt: "asc" },
    });

    if (eligible.length === 0) {
      throw new Error("No eligible unsettled commissions for this partner.");
    }

    let grossPaise = 0;
    let commissionPaise = 0;
    let netPaise = 0;
    for (const c of eligible) {
      grossPaise += toPaise(c.grossAmount);
      commissionPaise += toPaise(c.commissionAmount);
      netPaise += toPaise(c.netPayable);
    }

    const periodStart = eligible[0].createdAt;
    const periodEnd = eligible[eligible.length - 1].createdAt;
    const settlementRef = `SET-${Date.now().toString(36).toUpperCase()}-${Math.floor(
      100 + Math.random() * 900
    )}`;

    const isPaid = Boolean(args.markPaid && args.utrNumber);

    const settlement = await tx.partnerSettlement.create({
      data: {
        partnerId: args.partnerId,
        settlementRef,
        periodStart,
        periodEnd,
        grossTotal: fromPaise(grossPaise),
        commissionTotal: fromPaise(commissionPaise),
        netPayable: fromPaise(netPaise),
        status: isPaid ? "PAID" : "PENDING",
        utrNumber: args.utrNumber ?? null,
        processedById: args.adminUserId,
        paidAt: isPaid ? new Date() : null,
        notes: args.notes ?? null,
      },
    });

    await tx.partnerCommission.updateMany({
      where: { id: { in: eligible.map((c) => c.id) } },
      data: {
        settlementId: settlement.id,
        status: isPaid ? "SETTLED" : "ELIGIBLE",
      },
    });

    await recordAuditLog(
      {
        actorUserId: args.adminUserId,
        actorRole: "ADMIN",
        action: "CREATE_PARTNER_SETTLEMENT",
        entityType: "PartnerSettlement",
        entityId: settlement.id,
        afterData: {
          settlementRef,
          partnerId: args.partnerId,
          commissionCount: eligible.length,
          netPayable: settlement.netPayable.toString(),
          status: settlement.status,
        },
      },
      tx
    );

    const partner = await tx.partner.findUnique({
      where: { id: args.partnerId },
      select: { userId: true, email: true, mobile: true },
    });

    return { settlement, partner, isPaid };
  });

  if (result.isPaid && result.partner) {
    await notificationService.sendSettlementProcessed({
      partnerUserId: result.partner.userId,
      email: result.partner.email,
      phone: result.partner.mobile,
      settlementRef: result.settlement.settlementRef,
      netPayable: result.settlement.netPayable.toString(),
      utrNumber: result.settlement.utrNumber ?? "N/A",
    });
  }

  return result.settlement;
}
