import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { GUEST_CART_COOKIE_NAME } from "@/lib/auth/constants";

async function resolveOrCreateCart(createIfMissing: boolean) {
  const db = await ensureDbReady();
  const user = await getSessionUser();
  const cookieStore = await cookies();
  let guestToken = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value;

  if (user) {
    let userCart = await db.cart.findFirst({ where: { userId: user.id } });
    // Merge guest cart items on login if guest cart exists
    if (guestToken) {
      const guestCart = await db.cart.findUnique({
        where: { sessionToken: guestToken },
        include: { items: true },
      });
      if (guestCart && guestCart.items.length > 0) {
        if (!userCart) {
          userCart = await db.cart.create({ data: { userId: user.id } });
        }
        for (const item of guestCart.items) {
          await db.cartItem.upsert({
            where: {
              cartId_variantId: {
                cartId: userCart.id,
                variantId: item.variantId,
              },
            },
            update: { quantity: { increment: item.quantity } },
            create: {
              cartId: userCart.id,
              variantId: item.variantId,
              quantity: item.quantity,
            },
          });
        }
        await db.cart.delete({ where: { id: guestCart.id } });
      }
      cookieStore.delete(GUEST_CART_COOKIE_NAME);
    }
    if (!userCart && createIfMissing) {
      userCart = await db.cart.create({ data: { userId: user.id } });
    }
    return { db, cart: userCart };
  }

  if (!guestToken) {
    if (!createIfMissing) return { db, cart: null };
    guestToken = crypto.randomUUID();
    cookieStore.set(GUEST_CART_COOKIE_NAME, guestToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
  }

  let guestCart = await db.cart.findUnique({
    where: { sessionToken: guestToken },
  });
  if (!guestCart && createIfMissing) {
    guestCart = await db.cart.create({
      data: {
        sessionToken: guestToken,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
      },
    });
  }
  return { db, cart: guestCart };
}

async function loadHydratedCartItems(cartId: string | null) {
  if (!cartId) return [];
  const db = await ensureDbReady();
  const rows = await db.cartItem.findMany({
    where: { cartId },
    include: {
      variant: {
        include: {
          product: { include: { images: { orderBy: { sortOrder: "asc" } } } },
          inventories: {
            where: { isActive: true },
            include: { partner: { select: { status: true, deletedAt: true } } },
          },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return rows
    .filter((r) => r.variant.isActive && !r.variant.deletedAt && r.variant.product.isPublished)
    .map((r) => {
      const stock = r.variant.inventories
        .filter(
          (i) =>
            i.sourceType === "OWN" ||
            (i.partner?.status === "APPROVED" && !i.partner.deletedAt)
        )
        .reduce((s, i) => s + Math.max(0, i.availableQty - i.reservedQty), 0);

      return {
        variantId: r.variantId,
        productId: r.variant.productId,
        productSlug: r.variant.product.slug,
        productName: r.variant.product.name,
        variantName: r.variant.name,
        imageUrl: r.variant.product.images[0]?.url ?? "/images/plant-monstera.jpg",
        unitPrice: Number(r.variant.sellingPrice.toString()),
        quantity: r.quantity,
        availableStock: stock,
      };
    });
}

export async function GET() {
  const { cart } = await resolveOrCreateCart(false);
  const items = await loadHydratedCartItems(cart?.id ?? null);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = z
    .object({
      variantId: z.string().min(1),
      quantity: z.number().int().min(1).max(20),
    })
    .safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid cart item." }, { status: 400 });
  }

  const { db, cart } = await resolveOrCreateCart(true);
  if (!cart) {
    return NextResponse.json({ error: "Could not initialize cart." }, { status: 500 });
  }

  const variant = await db.productVariant.findFirst({
    where: {
      id: parsed.data.variantId,
      isActive: true,
      deletedAt: null,
      product: { isPublished: true, deletedAt: null },
    },
    include: {
      inventories: {
        where: { isActive: true },
        include: { partner: { select: { status: true, deletedAt: true } } },
      },
    },
  });

  if (!variant) {
    return NextResponse.json({ error: "Product variant not found." }, { status: 404 });
  }

  const stock = variant.inventories
    .filter(
      (i) =>
        i.sourceType === "OWN" ||
        (i.partner?.status === "APPROVED" && !i.partner.deletedAt)
    )
    .reduce((s, i) => s + Math.max(0, i.availableQty - i.reservedQty), 0);

  if (stock <= 0) {
    return NextResponse.json({ error: "This item is currently out of stock." }, { status: 409 });
  }

  const existing = await db.cartItem.findUnique({
    where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
  });
  const nextQty = Math.min(stock, (existing?.quantity ?? 0) + parsed.data.quantity);

  await db.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId: variant.id } },
    update: { quantity: nextQty },
    create: { cartId: cart.id, variantId: variant.id, quantity: nextQty },
  });

  const items = await loadHydratedCartItems(cart.id);
  return NextResponse.json({ items });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = z
    .object({
      variantId: z.string().min(1),
      quantity: z.number().int().min(0).max(20),
    })
    .safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
  }

  const { db, cart } = await resolveOrCreateCart(false);
  if (!cart) return NextResponse.json({ items: [] });

  if (parsed.data.quantity === 0) {
    await db.cartItem.deleteMany({
      where: { cartId: cart.id, variantId: parsed.data.variantId },
    });
  } else {
    const variant = await db.productVariant.findUnique({
      where: { id: parsed.data.variantId },
      include: {
        inventories: {
          where: { isActive: true },
          include: { partner: { select: { status: true, deletedAt: true } } },
        },
      },
    });
    const stock = (variant?.inventories ?? [])
      .filter(
        (i) =>
          i.sourceType === "OWN" ||
          (i.partner?.status === "APPROVED" && !i.partner.deletedAt)
      )
      .reduce((s, i) => s + Math.max(0, i.availableQty - i.reservedQty), 0);

    const cappedQty = Math.min(Math.max(1, stock), parsed.data.quantity);
    await db.cartItem.updateMany({
      where: { cartId: cart.id, variantId: parsed.data.variantId },
      data: { quantity: cappedQty },
    });
  }

  const items = await loadHydratedCartItems(cart.id);
  return NextResponse.json({ items });
}

export async function DELETE(req: NextRequest) {
  const variantId = req.nextUrl.searchParams.get("variantId");
  const { db, cart } = await resolveOrCreateCart(false);
  if (!cart) return NextResponse.json({ items: [] });

  if (variantId) {
    await db.cartItem.deleteMany({
      where: { cartId: cart.id, variantId },
    });
  } else {
    await db.cartItem.deleteMany({ where: { cartId: cart.id } });
  }

  const items = await loadHydratedCartItems(cart.id);
  return NextResponse.json({ items });
}
