import Link from "next/link";
import { redirect } from "next/navigation";
import { ensureDbReady } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { AccountShell } from "@/components/account/account-shell";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDateIN, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AccountOverviewPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?redirect=/account");

  const db = await ensureDbReady();
  const [orders, addressCount, wishlist] = await Promise.all([
    db.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    db.address.count({ where: { userId: user.id } }),
    db.wishlist.findUnique({
      where: { userId: user.id },
      include: { _count: { select: { items: true } } },
    }),
  ]);

  return (
    <AccountShell userName={user.fullName} userEmail={user.email}>
      <div className="space-y-6">
        <h1 className="font-display text-3xl font-semibold text-[#173D2B]">
          Welcome back, {user.fullName.split(" ")[0]}
        </h1>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs uppercase tracking-wider text-[#777F75]">
                Total Orders
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-[#173D2B]">
                {orders.length}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs uppercase tracking-wider text-[#777F75]">
                Saved Addresses
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-[#173D2B]">
                {addressCount}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5">
              <p className="text-xs uppercase tracking-wider text-[#777F75]">
                Wishlist Items
              </p>
              <p className="mt-1 font-serif text-2xl font-bold text-[#173D2B]">
                {wishlist?._count.items ?? 0}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Orders</CardTitle>
            <Link
              href="/account/orders"
              className="text-xs font-semibold text-[#356B45] hover:underline"
            >
              View all →
            </Link>
          </CardHeader>
          <CardContent>
            {orders.length === 0 ? (
              <p className="text-sm text-[#777F75]">
                You haven&apos;t placed any orders yet.{" "}
                <Link href="/plants" className="font-semibold text-[#173D2B] underline">
                  Browse plants
                </Link>
              </p>
            ) : (
              <div className="divide-y divide-[#E5E9E1]">
                {orders.map((o) => (
                  <div
                    key={o.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div>
                      <Link
                        href={`/account/orders/${o.id}`}
                        className="font-semibold text-[#173D2B] hover:underline"
                      >
                        {o.orderNumber}
                      </Link>
                      <p className="text-xs text-[#777F75]">
                        {formatDateIN(o.createdAt)} • Pincode {o.pincode}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="sage">{o.status}</Badge>
                      <span className="font-semibold">
                        {formatINR(o.totalAmount.toString())}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AccountShell>
  );
}
