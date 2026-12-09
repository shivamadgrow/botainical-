import { PrismaClient } from "@prisma/client";
import type { ServiceabilityResult } from "@/lib/types/catalog";
import { toPaise, fromPaiseNumber } from "@/lib/utils/money";

export async function checkPincodeServiceability(
  db: PrismaClient,
  rawPincode: string
): Promise<ServiceabilityResult> {
  const pincode = rawPincode.trim();
  if (!/^\d{6}$/.test(pincode)) {
    return {
      pincode,
      serviceable: false,
      fulfilmentSourceHint: "UNAVAILABLE",
      message: "Please enter a valid 6-digit Delhi NCR pincode.",
    };
  }

  const record = await db.pincode.findFirst({
    where: { code: pincode, isActive: true },
    include: {
      zone: true,
      partnerMappings: {
        where: {
          isActive: true,
          partner: { status: "APPROVED", deletedAt: null },
        },
        include: {
          partner: { select: { id: true, status: true } },
        },
      },
    },
  });

  if (!record || !record.zone.isActive) {
    return {
      pincode,
      serviceable: false,
      fulfilmentSourceHint: "UNAVAILABLE",
      message: `Delivery is currently unavailable for pincode ${pincode}. We only deliver to active Delhi NCR zones.`,
    };
  }

  const ownSupported = record.zone.ownNurserySupported;
  const partnerCount = record.partnerMappings.length;

  if (!ownSupported && partnerCount === 0) {
    return {
      pincode,
      serviceable: false,
      areaName: record.areaName,
      city: record.city,
      zoneName: record.zone.name,
      fulfilmentSourceHint: "UNAVAILABLE",
      message: `Delivery is temporarily unavailable in ${record.areaName} (${pincode}) because no active fulfilment source is assigned.`,
    };
  }

  const deliveryFeePaise = toPaise(record.zone.baseDeliveryFee);
  const freeAbovePaise = toPaise(record.zone.freeDeliveryAbove);

  const codEnabled = record.codEnabled && record.zone.codEnabled;
  const sourceHint = ownSupported ? "OWN" : "PARTNER";

  return {
    pincode,
    serviceable: true,
    areaName: record.areaName,
    city: record.city,
    zoneName: record.zone.name,
    estimatedDays: record.zone.estimatedDays,
    deliveryFee: fromPaiseNumber(deliveryFeePaise),
    freeDeliveryAbove: fromPaiseNumber(freeAbovePaise),
    codEnabled,
    fulfilmentSourceHint: sourceHint,
    message: `Deliverable to ${record.areaName}, ${record.city} (${pincode}) in ${record.zone.estimatedDays} day(s).`,
  };
}
