import Link from "next/link";
import { redirect } from "next/navigation";
import { ensureDbReady } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { getPublishedProducts } from "@/lib/services/catalogue.service";
import { AccountShell } from "@/components/account/account-shell";
import { ProductCard } from "@/components/storefront/product-card";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AccountWishlistPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?redirect=/account/wishlist");

  const db = await ensureDbReady();
  const wl = await db.wishlist.findUnique({
    where: { userId: user.id },
    include: { items: true },
  });
  const savedIds = new Set((wl?.items ?? []).map((i) => i.productId));
  const allProducts = await getPublishedProducts();
  const savedProducts = allProducts.filter((p) => savedIds.has(p.id));

  return (
    <AccountShell userName={user.fullName} userEmail={user.email}>
      <h1 className="mb-6 font-display text-2xl font-semibold text-[#173D2B]">
        Saved Plants &amp; Planters
      </h1>
      {savedProducts.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Tap the heart icon on any plant or pot to save it here for later."
          action={
            <Link
              href="/plants"
              className="inline-flex h-10 items-center rounded-md bg-[#173D2B] px-5 text-sm font-medium text-white hover:bg-[#356B45]"
            >
              Explore Plants
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {savedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </AccountShell>
  );
}
