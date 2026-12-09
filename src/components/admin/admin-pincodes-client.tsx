"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, DataTable, Input, Select } from "@/components/ui";
import { formatINR } from "@/lib/utils";

interface ZoneRow {
  id: string;
  name: string;
  city: string;
  baseDeliveryFee: number;
  freeDeliveryAbove: number;
  estimatedDays: number;
  codEnabled: boolean;
  ownNurserySupported: boolean;
  isActive: boolean;
}

interface PincodeRow {
  id: string;
  code: string;
  areaName: string;
  city: string;
  state: string;
  zoneName: string;
  isActive: boolean;
  codEnabled: boolean;
}

export function AdminPincodesClient({
  zones,
  pincodes,
}: {
  zones: ZoneRow[];
  pincodes: PincodeRow[];
}) {
  const router = useRouter();
  const [code, setCode] = React.useState("");
  const [areaName, setAreaName] = React.useState("");
  const [city, setCity] = React.useState("New Delhi");
  const [state, setState] = React.useState("Delhi");
  const [zoneId, setZoneId] = React.useState(zones[0]?.id ?? "");
  const [codEnabled, setCodEnabled] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [msg, setMsg] = React.useState("");

  async function handleAddPincode(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    const res = await fetch("/api/admin/pincodes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        areaName,
        city,
        state,
        zoneId,
        isActive: true,
        codEnabled,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setMsg(data.error ?? "Failed to save pincode.");
      return;
    }
    setCode("");
    setAreaName("");
    setMsg("Pincode saved.");
    router.refresh();
  }

  async function togglePincode(pin: PincodeRow, field: "isActive" | "codEnabled") {
    await fetch("/api/admin/pincodes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "PINCODE",
        id: pin.id,
        [field]: !pin[field],
      }),
    });
    router.refresh();
  }

  async function toggleZone(zone: ZoneRow, field: "isActive" | "ownNurserySupported" | "codEnabled") {
    await fetch("/api/admin/pincodes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "ZONE",
        id: zone.id,
        [field]: !zone[field],
      }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#173D2B]">
          Delhi NCR Delivery Zones &amp; Pincodes
        </h1>
        <p className="text-sm text-[#777F75]">
          Control which Delhi NCR pincodes are serviceable, whether Own Nursery
          or Partner delivery applies, and whether COD is permitted.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Delivery Zones</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-[#E5E9E1]">
          {zones.map((z) => (
            <div
              key={z.id}
              className="flex flex-wrap items-center justify-between gap-4 py-3 text-sm"
            >
              <div>
                <p className="font-semibold text-[#173D2B]">{z.name}</p>
                <p className="text-xs text-[#777F75]">
                  {z.city} • Base fee {formatINR(z.baseDeliveryFee)} • Free above{" "}
                  {formatINR(z.freeDeliveryAbove)} • {z.estimatedDays} day(s)
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={z.ownNurserySupported ? "secondary" : "outline"}
                  onClick={() => void toggleZone(z, "ownNurserySupported")}
                >
                  Own Nursery: {z.ownNurserySupported ? "Yes" : "Partner Only"}
                </Button>
                <Button
                  size="sm"
                  variant={z.codEnabled ? "outline" : "ghost"}
                  onClick={() => void toggleZone(z, "codEnabled")}
                >
                  COD: {z.codEnabled ? "On" : "Off"}
                </Button>
                <Button
                  size="sm"
                  variant={z.isActive ? "primary" : "danger"}
                  onClick={() => void toggleZone(z, "isActive")}
                >
                  {z.isActive ? "Active" : "Disabled"}
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add / Update Pincode</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddPincode} className="grid gap-4 sm:grid-cols-3">
            <Input
              label="6-digit Pincode"
              required
              maxLength={6}
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
            />
            <Input
              label="Area / Locality"
              required
              value={areaName}
              onChange={(e) => setAreaName(e.target.value)}
            />
            <Select
              label="Zone"
              value={zoneId}
              onChange={(e) => setZoneId(e.target.value)}
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </Select>
            <Input
              label="City"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <Input
              label="State"
              required
              value={state}
              onChange={(e) => setState(e.target.value)}
            />
            <div className="flex items-end gap-3">
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer pb-2">
                <input
                  type="checkbox"
                  checked={codEnabled}
                  onChange={(e) => setCodEnabled(e.target.checked)}
                  className="accent-[#173D2B]"
                />
                COD Enabled
              </label>
              <Button type="submit" loading={saving}>
                Save Pincode
              </Button>
            </div>
            {msg ? (
              <p className="sm:col-span-3 text-xs font-medium text-[#2E7D4F]">
                {msg}
              </p>
            ) : null}
          </form>
        </CardContent>
      </Card>

      <DataTable
        data={pincodes}
        keyField={(r) => r.id}
        searchPlaceholder="Search pincode, area, or city..."
        searchFilter={(r, q) =>
          `${r.code} ${r.areaName} ${r.city} ${r.zoneName}`
            .toLowerCase()
            .includes(q)
        }
        columns={[
          {
            key: "code",
            header: "Pincode",
            sortable: true,
            sortValue: (r) => r.code,
            render: (r) => (
              <span className="font-mono font-semibold text-[#173D2B]">
                {r.code}
              </span>
            ),
          },
          {
            key: "area",
            header: "Area & Zone",
            render: (r) => (
              <div className="text-xs">
                <p className="font-medium text-[#202820]">
                  {r.areaName} ({r.city})
                </p>
                <p className="text-[#777F75]">{r.zoneName}</p>
              </div>
            ),
          },
          {
            key: "cod",
            header: "COD",
            render: (r) => (
              <button
                type="button"
                onClick={() => void togglePincode(r, "codEnabled")}
                className="cursor-pointer"
              >
                <Badge variant={r.codEnabled ? "sage" : "outline"}>
                  {r.codEnabled ? "COD Allowed" : "Online Only"}
                </Badge>
              </button>
            ),
          },
          {
            key: "status",
            header: "Serviceable",
            render: (r) => (
              <Button
                size="sm"
                variant={r.isActive ? "primary" : "danger"}
                onClick={() => void togglePincode(r, "isActive")}
              >
                {r.isActive ? "Active" : "Disabled"}
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}
