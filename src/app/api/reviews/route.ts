import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { AuthorizationError, requireUser } from "@/lib/auth/guards";

const reviewSchema = z.object({
  orderId: z.string().min(1),
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  comment: z.string().trim().min(8, "Write at least 8 characters.").max(1000),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireUser();
    const body = await req.json().catch(() => null);
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid review input." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const order = await db.order.findFirst({
      where: {
        id: parsed.data.orderId,
        userId: user.id,
        status: "DELIVERED",
        items: { some: { variant: { productId: parsed.data.productId } } },
      },
    });

    if (!order) {
      return NextResponse.json(
        {
          error:
            "Only customers with a delivered order containing this item can submit a verified review.",
        },
        { status: 403 }
      );
    }

    const review = await db.productReview.upsert({
      where: {
        productId_userId_orderId: {
          productId: parsed.data.productId,
          userId: user.id,
          orderId: order.id,
        },
      },
      update: {
        rating: parsed.data.rating,
        title: parsed.data.title || null,
        comment: parsed.data.comment,
      },
      create: {
        productId: parsed.data.productId,
        userId: user.id,
        orderId: order.id,
        rating: parsed.data.rating,
        title: parsed.data.title || null,
        comment: parsed.data.comment,
        isVerifiedPurchase: true,
        isApproved: false, // Admin moderation queue
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Unable to submit review." }, { status: 500 });
  }
}
