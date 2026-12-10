import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ensureDbReady } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { AccountShell } from "@/components/account/account-shell";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { formatDateIN, formatINR } from "@/lib/utils";
import { OrderReviewForm } from "@/components/account/review-form";

export const dynamic = "force-dynamic";

export default async function AccountOrderDetailPage({
  params,
}: PageProps<"/account/orders/[orderId]">) {
  const user = await getSessionUser();
  if (!user) redirect("/login?redirect=/account/orders");

  const { orderId } = await params;
  const db = await ensureDbReady();

  // Strictly enforces ownership: userId === user.id
  const order = await db.order.findFirst({
    where: { id: orderId, userId: user.id },
    include: {
      items: { include: { variant: { include: { product: true } } } },
      fulfilments: {
        include: {
          partner: { select: { businessName: true, city: true } },
          items: { include: { orderItem: true } },
        },
      },
      events: { orderBy: { createdAt: "desc" } },
      payments: true,
      refunds: true,
    },
  });

  if (!order) notFound();

  const shipping = order.shippingSnapshot as {
    recipientName?: string;
    phone?: string;
    line1?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };

  const uniqueProducts = Array.from(
    new Map(
      order.items.map((item) => [
        item.variant.productId,
        { productId: item.variant.productId, productName: item.productName },
      ])
    ).values()
  );

  return (
    <AccountShell userName={user.fullName} userEmail={user.email}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/account/orders"
              className="text-xs font-semibold text-[#356B45] hover:underline"
            >
              ← Back to orders
            </Link>
            <h1 className="mt-1 font-display text-2xl font-semibold text-[#173D2B]">
              Order {order.orderNumber}
            </h1>
            <p className="text-xs text-[#777F75]">
              Placed on {formatDateIN(order.createdAt)} • Pincode {order.pincode}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="sage">{order.status}</Badge>
            <Badge variant={order.paymentStatus === "PAID" ? "success" : "outline"}>
              {order.paymentMethod} • {order.paymentStatus}
            </Badge>
          </div>
        </div>

        {/* Fulfilment Groups */}
        <div className="space-y-4">
          <h2 className="font-serif text-lg font-semibold text-[#173D2B]">
            Fulfilment Groups ({order.fulfilments.length})
          </h2>
          {order.fulfilments.map((f) => (
            <Card key={f.id}>
              <CardHeader className="flex flex-row items-center justify-between py-3">
                <div>
                  <CardTitle className="text-base">
                    {f.sourceType === "OWN"
                      ? "Botanic Home Flagship Nursery (Chhatarpur)"
                      : `${f.partner?.businessName ?? "Partner Nursery"}`}
                  </CardTitle>
                  <p className="text-xs text-[#777F75]">
                    Ref: {f.fulfilmentCode}
                    {f.trackingNote ? ` • Note: ${f.trackingNote}` : ""}
                  </p>
                </div>
                <Badge variant="forest">{f.status}</Badge>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {f.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between border-b border-[#E5E9E1]/60 py-2 last:border-0"
                  >
                    <span>
                      {item.orderItem.productName} ({item.orderItem.variantName}) ×{" "}
                      {item.quantity}
                    </span>
                    <span className="font-medium">
                      {formatINR(item.lineTotal.toString())}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Shipping & Payment Totals */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Delivery Address</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-[#202820] space-y-1">
              <p className="font-semibold">{shipping.recipientName}</p>
              <p className="text-xs text-[#777F75]">{shipping.line1}</p>
              <p className="text-xs text-[#777F75]">
                {shipping.city}, {shipping.state} — {shipping.pincode}
              </p>
              <p className="text-xs text-[#777F75]">Phone: {shipping.phone}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Payment Breakdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#777F75]">Subtotal</span>
                <span>{formatINR(order.subtotal.toString())}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#777F75]">Delivery Fee</span>
                <span>{formatINR(order.deliveryFee.toString())}</span>
              </div>
              {Number(order.discountAmount.toString()) > 0 ? (
                <div className="flex justify-between text-[#2E7D4F]">
                  <span>Discount ({order.couponCode})</span>
                  <span>−{formatINR(order.discountAmount.toString())}</span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-[#E5E9E1] pt-2 font-bold text-[#173D2B]">
                <span>Total</span>
                <span>{formatINR(order.totalAmount.toString())}</span>
              </div>
              {order.refunds.length > 0 ? (
                <p className="text-xs font-medium text-[#2E7D4F]">
                  Refund processed:{" "}
                  {formatINR(order.refunds[0].amount.toString())} (
                  {order.refunds[0].status})
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>

        {/* Order Event Audit Timeline */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Order Timeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {order.events.map((ev) => (
              <div
                key={ev.id}
                className="flex items-start justify-between border-b border-[#E5E9E1]/60 pb-2 last:border-0"
              >
                <div>
                  <p className="font-semibold text-[#173D2B]">{ev.eventType}</p>
                  <p className="text-[#777F75]">{ev.message}</p>
                </div>
                <span className="text-[#777F75]">
                  {formatDateIN(ev.createdAt)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        {order.status === "DELIVERED" ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Share a Verified Review
              </CardTitle>
            </CardHeader>
            <CardContent>
              <OrderReviewForm orderId={order.id} products={uniqueProducts} />
            </CardContent>
          </Card>
        ) : null}
      </div>
    </AccountShell>
  );
}
