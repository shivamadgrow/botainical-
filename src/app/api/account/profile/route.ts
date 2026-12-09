import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { AuthorizationError, requireUser } from "@/lib/auth/guards";

const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .trim()
    .regex(/^(\+91)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number.")
    .optional()
    .or(z.literal("")),
  preferredPincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter a 6-digit pincode.")
    .optional()
    .or(z.literal("")),
});

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile input." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const updated = await db.userProfile.upsert({
      where: { userId: user.id },
      update: {
        fullName: parsed.data.fullName,
        phone: parsed.data.phone || null,
        preferredPincode: parsed.data.preferredPincode || null,
      },
      create: {
        userId: user.id,
        fullName: parsed.data.fullName,
        phone: parsed.data.phone || null,
        preferredPincode: parsed.data.preferredPincode || null,
      },
    });

    return NextResponse.json({ profile: updated });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Unable to update profile." },
      { status: 500 }
    );
  }
}
