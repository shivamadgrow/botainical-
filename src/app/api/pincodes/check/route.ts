import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { ensureDbReady } from "@/lib/db/prisma";
import { checkPincodeServiceability } from "@/lib/services/pincode.service";
import { PINCODE_COOKIE_NAME } from "@/lib/auth/constants";
import { checkRateLimit } from "@/lib/security/rate-limit";

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`pincode:${ip}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { serviceable: false, message: "Too many pincode checks. Wait a moment." },
      { status: 429 }
    );
  }

  const pincode = (req.nextUrl.searchParams.get("pincode") ?? "").trim();
  const db = await ensureDbReady();
  const result = await checkPincodeServiceability(db, pincode);

  if (/^\d{6}$/.test(pincode)) {
    const cookieStore = await cookies();
    cookieStore.set(PINCODE_COOKIE_NAME, pincode, {
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
  }

  return NextResponse.json(result, {
    status: /^\d{6}$/.test(pincode) ? 200 : 400,
  });
}
