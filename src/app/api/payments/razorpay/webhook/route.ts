import { NextRequest, NextResponse } from "next/server";
import { ensureDbReady } from "@/lib/db/prisma";
import { processRazorpayWebhook } from "@/lib/services/payment.service";

export async function POST(req: NextRequest) {
  const signature = req.headers.get("x-razorpay-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing x-razorpay-signature header." },
      { status: 400 }
    );
  }

  const rawBody = await req.text();
  try {
    const db = await ensureDbReady();
    const result = await processRazorpayWebhook(db, rawBody, signature);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook rejected." },
      { status: 400 }
    );
  }
}
