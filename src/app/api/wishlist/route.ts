import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";

export async function GET() {
  const user = await getSessionUser();
  if (user) {
    const db = await ensureDbReady();
    const wl = await db.wishlist.findUnique({
      where: { userId: user.id },
      include: { items: true },
    });
    return NextResponse.json({
      productIds: wl?.items.map((i) => i.productId) ?? [],
    });
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get("vanaura_wishlist")?.value;
  let productIds: string[] = [];
  if (raw) {
    try {
      const parsed = z.array(z.string()).safeParse(JSON.parse(raw));
      if (parsed.success) productIds = parsed.data;
    } catch {
      productIds = [];
    }
  }
  return NextResponse.json({ productIds });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = z.object({ productId: z.string().min(1) }).safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  const user = await getSessionUser();
  if (user) {
    const db = await ensureDbReady();
    const wl = await db.wishlist.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });

    const existing = await db.wishlistItem.findUnique({
      where: {
        wishlistId_productId: {
          wishlistId: wl.id,
          productId: parsed.data.productId,
        },
      },
    });

    let saved = false;
    if (existing) {
      await db.wishlistItem.delete({ where: { id: existing.id } });
    } else {
      await db.wishlistItem.create({
        data: { wishlistId: wl.id, productId: parsed.data.productId },
      });
      saved = true;
    }

    const updated = await db.wishlistItem.findMany({
      where: { wishlistId: wl.id },
      select: { productId: true },
    });
    return NextResponse.json({
      productIds: updated.map((i) => i.productId),
      saved,
    });
  }

  const cookieStore = await cookies();
  const raw = cookieStore.get("vanaura_wishlist")?.value;
  let ids: string[] = [];
  if (raw) {
    try {
      const arr = z.array(z.string()).safeParse(JSON.parse(raw));
      if (arr.success) ids = arr.data;
    } catch {
      ids = [];
    }
  }

  let saved = false;
  if (ids.includes(parsed.data.productId)) {
    ids = ids.filter((id) => id !== parsed.data.productId);
  } else {
    ids.push(parsed.data.productId);
    saved = true;
  }

  cookieStore.set("vanaura_wishlist", JSON.stringify(ids), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return NextResponse.json({ productIds: ids, saved });
}
