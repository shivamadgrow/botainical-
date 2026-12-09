"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Input } from "@/components/ui";
import { formatDateIN, formatINR } from "@/lib/utils";

interface PartnerFulfilmentRow {
  id: string;
  fulfilmentCode: string;
  status: string;
  subtotal: string;
  pincode: string;
  orderNumber: string;
  createdAt: string;
  trackingNote: string | null;
  items: Array<{
    id: string;
    productName: string;
    variantName: string;
    quantity: number;
    lineTotal: string;
  }>;
}

const NEXT_ACTIONS: Record<
  string,
  Array<{ nextStatus: string; label: string; variant: "primary" | "secondary" | "danger" }>
> = {
  PENDING_PARTNER_ACCEPTANCE: [
    { nextStatus: "ACCEPTED", label: "Accept Order", variant: "primary" },
    { nextStatus: "REJECTED", label: "Reject", variant: "danger" },
  ],
  ACCEPTED: [
    { nextStatus: "PREPARING", label: "Mark Preparing", variant: "secondary" },
    { nextStatus: "READY_FOR_DISPATCH", label: "Ready for Dispatch", variant: "primary" },
  ],
  PREPARING: [
    { nextStatus: "READY_FOR_DISPATCH", label: "Ready for Dispatch", variant: "primary" },
  ],
  READY_FOR_DISPATCH: [
    { nextStatus: "DISPATCHED", label: "Mark Dispatched", variant: "primary" },
  ],
  DISPATCHED: [
    { nextStatus: "DELIVERED", label: "Confirm Delivered", variant: "primary" },
  ],
};

export function PartnerOrdersClient({
  fulfilments,
}: {
  fulfilments: PartnerFulfilmentRow[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [notes, setNotes] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState("");

  async function updateStatus(fulfilmentId: string, nextStatus: string) {
    setBusyId(fulfilmentId);
    setError("");
    const res = await fetch(`/api/partner/orders/${fulfilmentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nextStatus,
        note: notes[fulfilmentId] || undefined,
      }),
    });
    const data = await res.json();
    setBusyId(null);
    if (!res.ok) {
      setError(data.error ?? "Status update failed.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#173D2B]">
          Partner Orders &amp; Fulfilment Workflow
        </h1>
        <p className="text-sm text-[#777F75]">
          Accept new orders within your SLA, record preparation and dispatch
          notes, and confirm delivery to trigger commission eligibility.
        </p>
      </div>

      {error ? (
        <p className="rounded-md bg-[#FCECEC] p-3 text-xs font-medium text-[#C83E3E]">
          {error}
        </p>
      ) : null}

      {fulfilments.length === 0 ? (
        <EmptyState
          title="No orders assigned yet"
          description="When customers order in your serviceable Delhi NCR pincodes, new fulfilments will appear here."
        />
      ) : (
        <div className="space-y-4">
          {fulfilments.map((f) => {
            const actions = NEXT_ACTIONS[f.status] ?? [];
            return (
              <Card key={f.id}>
                <CardHeader className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                  <div>
                    <CardTitle className="text-base">
                      {f.fulfilmentCode} • Order {f.orderNumber}
                    </CardTitle>
                    <p className="text-xs text-[#777F75]">
                      Pincode {f.pincode} • {formatDateIN(f.createdAt)} • Value{" "}
                      {formatINR(f.subtotal)}
                    </p>
                  </div>
                  <Badge variant="forest">{f.status}</Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ul className="divide-y divide-[#E5E9E1]/60 text-sm">
                    {f.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex justify-between py-1.5"
                      >
                        <span>
                          {item.productName} ({item.variantName}) ×{" "}
                          {item.quantity}
                        </span>
                        <span className="font-medium">
                          {formatINR(item.lineTotal)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {actions.length > 0 ? (
                    <div className="flex flex-col gap-3 border-t border-[#E5E9E1] pt-3 sm:flex-row sm:items-end">
                      <div className="flex-1">
                        <Input
                          placeholder="Dispatch / rider / proof note (optional)"
                          value={notes[f.id] ?? f.trackingNote ?? ""}
                          onChange={(e) =>
                            setNotes((prev) => ({
                              ...prev,
                              [f.id]: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {actions.map((act) => (
                          <Button
                            key={act.nextStatus}
                            variant={act.variant}
                            size="sm"
                            loading={busyId === f.id}
                            onClick={() =>
                              void updateStatus(f.id, act.nextStatus)
                            }
                          >
                            {act.label}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
