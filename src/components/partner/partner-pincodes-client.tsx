"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/ui";
import { formatINR } from "@/lib/utils";

interface PartnerPinRow {
  pincodeId: string;
  code: string;
  areaName: string;
  city: string;
  mapped: boolean;
  isActive: boolean;
  deliveryFee: number;
  estimatedDays: number;
}

export function PartnerPincodesClient({ rows }: { rows: PartnerPinRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [fees, setFees] = React.useState<Record<string, string>>(
    Object.fromEntries(rows.map((r) => [r.pincodeId, String(r.deliveryFee)]))
  );

  async function saveMapping(row: PartnerPinRow, isActive: boolean) {
    setBusyId(row.pincodeId);
    await fetch("/api/partner/pincodes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pincodeId: row.pincodeId,
        deliveryFee: Number(fees[row.pincodeId] ?? row.deliveryFee),
        estimatedDays: row.estimatedDays,
        isActive,
      }),
    });
    setBusyId(null);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#173D2B]">
          Serviceable Delhi NCR Pincodes
        </h1>
        <p className="text-sm text-[#777F75]">
          Enable or pause admin-approved Delhi NCR pincodes you deliver to and
          set your local delivery fee.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Approved NCR Pincode Coverage</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-[#E5E9E1]">
          {rows.map((r) => (
            <div
              key={r.pincodeId}
              className="flex flex-wrap items-center justify-between gap-4 py-3 text-sm"
            >
              <div>
                <p className="font-semibold text-[#173D2B]">
                  {r.code} — {r.areaName}
                </p>
                <p className="text-xs text-[#777F75]">
                  {r.city} • Est. {r.estimatedDays} day(s) • Current fee{" "}
                  {formatINR(r.deliveryFee)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-24">
                  <Input
                    type="number"
                    min={0}
                    max={500}
                    aria-label={`Delivery fee for ${r.code}`}
                    value={fees[r.pincodeId] ?? "59"}
                    onChange={(e) =>
                      setFees((prev) => ({
                        ...prev,
                        [r.pincodeId]: e.target.value,
                      }))
                    }
                  />
                </div>
                <Badge variant={r.isActive && r.mapped ? "success" : "outline"}>
                  {r.isActive && r.mapped ? "Active" : "Inactive"}
                </Badge>
                <Button
                  size="sm"
                  variant={r.isActive && r.mapped ? "outline" : "primary"}
                  loading={busyId === r.pincodeId}
                  onClick={() =>
                    void saveMapping(r, !(r.isActive && r.mapped))
                  }
                >
                  {r.isActive && r.mapped ? "Pause" : "Enable"}
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
