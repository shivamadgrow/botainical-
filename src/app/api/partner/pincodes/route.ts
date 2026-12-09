import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import {
  AuthorizationError,
  requireApprovedPartner,
} from "@/lib/auth/guards";
import { fromPaise, toPaise } from "@/lib/utils/money";

const pincodeMappingSchema = z.object({
  pincodeId: z.string().min(1),
  deliveryFee: z.coerce.number().min(0).max(500),
  estimatedDays: z.coerce.number().int().min(1).max(7),
  isActive: z.boolean(),
});

export async function POST(req: NextRequest) {
  try {
    const { partnerId } = await requireApprovedPartner();
    const body = await req.json().catch(() => null);
    const parsed = pincodeMappingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid pincode mapping." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const record = await db.partnerServicePincode.upsert({
      where: {
        partnerId_pincodeId: {
          partnerId,
          pincodeId: parsed.data.pincodeId,
        },
      },
      update: {
        deliveryFee: fromPaise(toPaise(parsed.data.deliveryFee)),
        estimatedDays: parsed.data.estimatedDays,
        isActive: parsed.data.isActive,
      },
      create: {
        partnerId,
        pincodeId: parsed.data.pincodeId,
        deliveryFee: fromPaise(toPaise(parsed.data.deliveryFee)),
        estimatedDays: parsed.data.estimatedDays,
        isActive: parsed.data.isActive,
      },
    });

    return NextResponse.json({ mapping: record });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to save pincode setting." }, { status: 400 });
  }
}
