"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, DataTable, Input } from "@/components/ui";
import { formatDateIN, formatINR } from "@/lib/utils";

interface AdminOrderRow {
  id: string;
  orderNumber: string;
  customerEmail: string;
  customerName: string;
  pincode: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
  createdAt: string;
  fulfilments: Array<{
    id: string;
    fulfilmentCode: string;
    sourceType: "OWN" | "PARTNER";
    sourceName: string;
    status: string;
  }>;
}

export function AdminOrdersClient({ orders }: { orders: AdminOrderRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [refundReason, setRefundReason] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState("");

  async function advanceOwnFulfilment(fulfilmentId: string, nextStatus: string) {
    setBusyId(fulfilmentId);
    setError("");
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_FULFILMENT",
        fulfilmentId,
        nextStatus,
      }),
    });
    const data = await res.json();
    setBusyId(null);
    if (!res.ok) setError(data.error ?? "Update failed.");
    router.refresh();
  }

  async function cancelAndRefund(orderId: string) {
    setBusyId(orderId);
    setError("");
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CANCEL_AND_REFUND",
        orderId,
        reason: refundReason[orderId]?.trim() || "Cancelled by admin operations",
      }),
    });
    const data = await res.json();
    setBusyId(null);
    if (!res.ok) setError(data.error ?? "Cancellation failed.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#173D2B]">
          Orders, Fulfilments, Payments &amp; Refunds
        </h1>
        <p className="text-sm text-[#777F75]">
          Inspect customer orders, progress Own Nursery fulfilments, and process
          audited cancellations &amp; Razorpay refunds.
        </p>
      </div>

      {error ? (
        <p className="rounded-md bg-[#FCECEC] p-3 text-xs font-medium text-[#C83E3E]">
          {error}
        </p>
      ) : null}

      <DataTable
        data={orders}
        keyField={(r) => r.id}
        searchPlaceholder="Search order #, customer, or pincode..."
        searchFilter={(r, q) =>
          `${r.orderNumber} ${r.customerEmail} ${r.customerName} ${r.pincode}`
            .toLowerCase()
            .includes(q)
        }
        columns={[
          {
            key: "order",
            header: "Order & Customer",
            sortable: true,
            sortValue: (r) => r.createdAt,
            render: (r) => (
              <div className="text-xs space-y-0.5">
                <p className="font-semibold text-[#173D2B]">{r.orderNumber}</p>
                <p>{r.customerName}</p>
                <p className="text-[#777F75]">
                  Pin {r.pincode} • {formatDateIN(r.createdAt)}
                </p>
              </div>
            ),
          },
          {
            key: "fulfilments",
            header: "Fulfilment Groups",
            render: (r) => (
              <div className="space-y-2 text-xs">
                {r.fulfilments.map((f) => (
                  <div key={f.id} className="rounded border border-[#E5E9E1] p-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">{f.sourceName}</span>
                      <Badge variant="sage">{f.status}</Badge>
                    </div>
                    {f.sourceType === "OWN" &&
                    ["ACCEPTED", "PREPARING", "READY_FOR_DISPATCH", "DISPATCHED"].includes(
                      f.status
                    ) ? (
                      <div className="mt-1.5 flex gap-1.5">
                        {f.status !== "DISPATCHED" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            loading={busyId === f.id}
                            onClick={() =>
                              void advanceOwnFulfilment(f.id, "DISPATCHED")
                            }
                          >
                            Dispatch OWN
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            loading={busyId === f.id}
                            onClick={() =>
                              void advanceOwnFulfilment(f.id, "DELIVERED")
                            }
                          >
                            Mark Delivered
                          </Button>
                        )}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            ),
          },
          {
            key: "total",
            header: "Payment & Total",
            sortable: true,
            sortValue: (r) => r.totalAmount,
            render: (r) => (
              <div className="text-xs space-y-1">
                <p className="font-bold text-[#173D2B]">
                  {formatINR(r.totalAmount)}
                </p>
                <Badge
                  variant={
                    r.paymentStatus === "PAID"
                      ? "success"
                      : r.paymentStatus === "REFUNDED"
                      ? "accent"
                      : "outline"
                  }
                >
                  {r.paymentMethod} • {r.paymentStatus}
                </Badge>
                <div>
                  <Badge variant="sage">{r.status}</Badge>
                </div>
              </div>
            ),
          },
          {
            key: "refund",
            header: "Cancel / Refund",
            render: (r) =>
              !["CANCELLED", "REFUNDED", "PAYMENT_FAILED"].includes(r.status) ? (
                <div className="space-y-1.5 max-w-[180px]">
                  <Input
                    placeholder="Reason..."
                    value={refundReason[r.id] ?? ""}
                    onChange={(e) =>
                      setRefundReason((prev) => ({
                        ...prev,
                        [r.id]: e.target.value,
                      }))
                    }
                  />
                  <Button
                    size="sm"
                    variant="danger"
                    loading={busyId === r.id}
                    onClick={() => void cancelAndRefund(r.id)}
                  >
                    Cancel &amp; Refund
                  </Button>
                </div>
              ) : (
                <span className="text-xs text-[#777F75]">Closed</span>
              ),
          },
        ]}
      />
    </div>
  );
}
