import { InventorySourceType, PrismaClient } from "@prisma/client";
import { toPaise } from "@/lib/utils/money";

export interface AllocationRequestedItem {
  variantId: string;
  quantity: number;
}

export interface PlannedFulfilmentItem {
  variantId: string;
  sku: string;
  productName: string;
  variantName: string;
  inventoryId: string;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
}

export interface PlannedFulfilmentGroup {
  sourceType: InventorySourceType;
  partnerId: string | null;
  sourceLabel: string;
  estimatedDays: number;
  deliveryFeePaise: number;
  subtotalPaise: number;
  items: PlannedFulfilmentItem[];
}

export interface AllocationPlanResult {
  ok: boolean;
  pincode: string;
  codEnabled: boolean;
  isMixedSource: boolean;
  groups: PlannedFulfilmentGroup[];
  subtotalPaise: number;
  deliveryFeePaise: number;
  unavailableItems: Array<{
    variantId: string;
    name: string;
    reason: string;
  }>;
  message: string;
}

/**
 * Core Inventory & Order Allocation Engine:
 * 1. Validates active Delhi NCR pincode and zone.
 * 2. Prioritizes OWN nursery if it serves the zone and can fulfil the entire order.
 * 3. Falls back item-by-item to OWN (if supported & stocked) or highest-ranked
 *    approved PARTNER nursery serving that pincode with available stock & capacity.
 * 4. Separates mixed-source orders into distinct Fulfilment groups cleanly.
 */
export async function planOrderAllocation(
  db: PrismaClient,
  pincodeCode: string,
  requestedItems: AllocationRequestedItem[]
): Promise<AllocationPlanResult> {
  const cleanPin = pincodeCode.trim();
  const pincode = await db.pincode.findFirst({
    where: { code: cleanPin, isActive: true },
    include: { zone: true },
  });

  if (!pincode || !pincode.zone.isActive) {
    return {
      ok: false,
      pincode: cleanPin,
      codEnabled: false,
      isMixedSource: false,
      groups: [],
      subtotalPaise: 0,
      deliveryFeePaise: 0,
      unavailableItems: [],
      message: `Delivery is unavailable for pincode ${cleanPin}.`,
    };
  }

  const variantIds = requestedItems.map((i) => i.variantId);
  const variants = await db.productVariant.findMany({
    where: {
      id: { in: variantIds },
      isActive: true,
      deletedAt: null,
      product: { isPublished: true, deletedAt: null },
    },
    include: {
      product: true,
      inventories: {
        where: { isActive: true },
        include: {
          partner: {
            include: {
              servicePincodes: {
                where: { pincodeId: pincode.id, isActive: true },
              },
            },
          },
        },
      },
    },
  });

  const variantMap = new Map(variants.map((v) => [v.id, v]));

  // Check active partner fulfilment counts today to respect dailyOrderCapacity
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const partnerTodayCounts = await db.fulfilment.groupBy({
    by: ["partnerId"],
    where: {
      sourceType: "PARTNER",
      partnerId: { not: null },
      createdAt: { gte: startOfDay },
      status: { notIn: ["REJECTED", "CANCELLED"] },
    },
    _count: { id: true },
  });
  const partnerLoadMap = new Map<string, number>();
  for (const row of partnerTodayCounts) {
    if (row.partnerId) partnerLoadMap.set(row.partnerId, row._count.id);
  }

  const ownSupported = pincode.zone.ownNurserySupported;

  // Step 3: Check if OWN nursery can fulfil the ENTIRE order
  let canOwnFulfilAll = ownSupported;
  const ownAssignments: PlannedFulfilmentItem[] = [];

  if (ownSupported) {
    for (const req of requestedItems) {
      const variant = variantMap.get(req.variantId);
      if (!variant) {
        canOwnFulfilAll = false;
        break;
      }
      const ownInv = variant.inventories.find((inv) => inv.sourceType === "OWN");
      const freeQty = ownInv ? ownInv.availableQty - ownInv.reservedQty : 0;
      if (!ownInv || freeQty < req.quantity) {
        canOwnFulfilAll = false;
        break;
      }
      const unitPricePaise = toPaise(ownInv.sellingPrice);
      ownAssignments.push({
        variantId: variant.id,
        sku: variant.sku,
        productName: variant.product.name,
        variantName: variant.name,
        inventoryId: ownInv.id,
        quantity: req.quantity,
        unitPricePaise,
        lineTotalPaise: unitPricePaise * req.quantity,
      });
    }
  }

  if (canOwnFulfilAll && ownAssignments.length === requestedItems.length) {
    const subtotalPaise = ownAssignments.reduce(
      (sum, item) => sum + item.lineTotalPaise,
      0
    );
    const freeAbovePaise = toPaise(pincode.zone.freeDeliveryAbove);
    const zoneBaseFeePaise = toPaise(pincode.zone.baseDeliveryFee);
    const deliveryFeePaise =
      subtotalPaise >= freeAbovePaise ? 0 : zoneBaseFeePaise;

    return {
      ok: true,
      pincode: cleanPin,
      codEnabled: pincode.codEnabled && pincode.zone.codEnabled,
      isMixedSource: false,
      groups: [
        {
          sourceType: "OWN",
          partnerId: null,
          sourceLabel: "Botanic Home Flagship Nursery (Chhatarpur)",
          estimatedDays: pincode.zone.estimatedDays,
          deliveryFeePaise,
          subtotalPaise,
          items: ownAssignments,
        },
      ],
      subtotalPaise,
      deliveryFeePaise,
      unavailableItems: [],
      message: "All items available from Botanic Home Flagship Nursery.",
    };
  }

  // Step 4: Item-by-item fallback (OWN where possible, else ranked eligible PARTNER)
  const unavailableItems: Array<{ variantId: string; name: string; reason: string }> = [];
  const groupMap = new Map<string, PlannedFulfilmentGroup>();

  for (const req of requestedItems) {
    const variant = variantMap.get(req.variantId);
    if (!variant) {
      unavailableItems.push({
        variantId: req.variantId,
        name: "Unknown item",
        reason: "Product is no longer published.",
      });
      continue;
    }

    const ownInv = ownSupported
      ? variant.inventories.find(
          (inv) =>
            inv.sourceType === "OWN" &&
            inv.availableQty - inv.reservedQty >= req.quantity
        )
      : undefined;

    if (ownInv) {
      const key = "OWN";
      const unitPricePaise = toPaise(ownInv.sellingPrice);
      const lineTotalPaise = unitPricePaise * req.quantity;
      const existing = groupMap.get(key) ?? {
        sourceType: "OWN" as const,
        partnerId: null,
        sourceLabel: "Botanic Home Flagship Nursery (Chhatarpur)",
        estimatedDays: pincode.zone.estimatedDays,
        deliveryFeePaise: toPaise(pincode.zone.baseDeliveryFee),
        subtotalPaise: 0,
        items: [],
      };
      existing.subtotalPaise += lineTotalPaise;
      existing.items.push({
        variantId: variant.id,
        sku: variant.sku,
        productName: variant.product.name,
        variantName: variant.name,
        inventoryId: ownInv.id,
        quantity: req.quantity,
        unitPricePaise,
        lineTotalPaise,
      });
      groupMap.set(key, existing);
      continue;
    }

    // Rank eligible APPROVED partners serving this pincode with stock & capacity
    const eligiblePartnerInventories = variant.inventories
      .filter((inv) => {
        if (inv.sourceType !== "PARTNER" || !inv.partner) return false;
        if (inv.partner.status !== "APPROVED" || inv.partner.deletedAt) return false;
        if (inv.partner.servicePincodes.length === 0) return false;
        const todayCount = partnerLoadMap.get(inv.partner.id) ?? 0;
        if (todayCount >= inv.partner.dailyOrderCapacity) return false;
        return inv.availableQty - inv.reservedQty >= req.quantity;
      })
      .sort((a, b) => {
        const pa = a.partner!;
        const pb = b.partner!;
        const feeA = toPaise(pa.servicePincodes[0].deliveryFee);
        const feeB = toPaise(pb.servicePincodes[0].deliveryFee);
        const scoreA =
          pa.priorityScore * 10 -
          feeA / 100 -
          pa.responseSlaMinutes / 30 +
          (a.availableQty - a.reservedQty);
        const scoreB =
          pb.priorityScore * 10 -
          feeB / 100 -
          pb.responseSlaMinutes / 30 +
          (b.availableQty - b.reservedQty);
        return scoreB - scoreA;
      });

    const chosen = eligiblePartnerInventories[0];
    if (!chosen || !chosen.partner) {
      unavailableItems.push({
        variantId: variant.id,
        name: `${variant.product.name} (${variant.name})`,
        reason: `Insufficient stock across nurseries serving pincode ${cleanPin}.`,
      });
      continue;
    }

    const partner = chosen.partner;
    const serviceCfg = partner.servicePincodes[0];
    const key = `PARTNER:${partner.id}`;
    const unitPricePaise = toPaise(chosen.sellingPrice);
    const lineTotalPaise = unitPricePaise * req.quantity;

    const existing = groupMap.get(key) ?? {
      sourceType: "PARTNER" as const,
      partnerId: partner.id,
      sourceLabel: `${partner.businessName} (Partner Nursery)`,
      estimatedDays: serviceCfg.estimatedDays,
      deliveryFeePaise: toPaise(serviceCfg.deliveryFee),
      subtotalPaise: 0,
      items: [],
    };
    existing.subtotalPaise += lineTotalPaise;
    existing.items.push({
      variantId: variant.id,
      sku: variant.sku,
      productName: variant.product.name,
      variantName: variant.name,
      inventoryId: chosen.id,
      quantity: req.quantity,
      unitPricePaise,
      lineTotalPaise,
    });
    groupMap.set(key, existing);
  }

  if (unavailableItems.length > 0) {
    return {
      ok: false,
      pincode: cleanPin,
      codEnabled: pincode.codEnabled && pincode.zone.codEnabled,
      isMixedSource: false,
      groups: [],
      subtotalPaise: 0,
      deliveryFeePaise: 0,
      unavailableItems,
      message: `${unavailableItems.length} item(s) cannot be fulfilled for pincode ${cleanPin}.`,
    };
  }

  const freeAbovePaise = toPaise(pincode.zone.freeDeliveryAbove);
  const groups = Array.from(groupMap.values()).map((g) => ({
    ...g,
    deliveryFeePaise: g.subtotalPaise >= freeAbovePaise ? 0 : g.deliveryFeePaise,
  }));

  const subtotalPaise = groups.reduce((s, g) => s + g.subtotalPaise, 0);
  const deliveryFeePaise = groups.reduce((s, g) => s + g.deliveryFeePaise, 0);
  const isMixedSource = groups.length > 1;

  return {
    ok: true,
    pincode: cleanPin,
    codEnabled: pincode.codEnabled && pincode.zone.codEnabled,
    isMixedSource,
    groups,
    subtotalPaise,
    deliveryFeePaise,
    unavailableItems: [],
    message: isMixedSource
      ? "Items will be dispatched in separate deliveries from our nursery network."
      : `Fulfilled via ${groups[0].sourceLabel}.`,
  };
}
