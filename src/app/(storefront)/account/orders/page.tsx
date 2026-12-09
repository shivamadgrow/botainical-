import Link from "next/link";
import { redirect } from "next/navigation";
import { ensureDbReady } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { AccountShell } from "@/components/account/account-shell";
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState } from "@/components/ui";
import { formatDateIN, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AccountOrdersPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?redirect=/account/orders");

  const db = await ensureDbReady();
  const orders = await db.order.findMany({
    where: { userId: user.id },
    include: {
      items: true,
      fulfilments: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AccountShell userName={user.fullName} userEmail={user.email}>
      <Card>
        <CardHeader>
          <CardTitle>Order History &amp; Tracking</CardTitle>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <EmptyState
              title="No orders placed yet"
              description="Once you place an order, you can track each nursery fulfilment and download order details here."
              action={
                <Link
                  href="/plants"
                  className="inline-flex h-10 items-center rounded-md bg-[#173D2B] px-5 text-sm font-medium text-white hover:bg-[#356B45]"
                >
                  Shop Plants
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {orders.map((order) => (
                <Link
                  key={order.id}
                  href={`/account/orders/${order.id}`}
                  className="block rounded-lg border border-[#E5E9E1] p-4 transition-colors hover:bg-[#EDF3E9]/35"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#173D2B]">
                        {order.orderNumber}
                      </p>
                      <p className="text-xs text-[#777F75]">
                        Placed {formatDateIN(order.createdAt)} •{" "}
                        {order.items.length} item(s) •{" "}
                        {order.fulfilments.length} fulfilment group(s)
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="sage">{order.status}</Badge>
                      <Badge
                        variant={
                          order.paymentStatus === "PAID"
                            ? "success"
                            : order.paymentStatus === "FAILED"
                            ? "danger"
                            : "outline"
                        }
                      >
                        {order.paymentMethod} • {order.paymentStatus}
                      </Badge>
                      <span className="font-bold text-[#173D2B]">
                        {formatINR(order.totalAmount.toString())}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </AccountShell>
  );
}
