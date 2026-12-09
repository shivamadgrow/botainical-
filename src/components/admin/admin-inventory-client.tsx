"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, DataTable, Input, Select } from "@/components/ui";
import { formatINR } from "@/lib/utils";

interface InvRow {
  id: string;
  variantId: string;
  productName: string;
  variantName: string;
  sku: string;
  sourceType: "OWN" | "PARTNER";
  sourceName: string;
  availableQty: number;
  reservedQty: number;
  sellingPrice: number;
  isActive: boolean;
}

export function AdminInventoryClient({ rows }: { rows: InvRow[] }) {
  const router = useRouter();
  const [tab, setTab] = React.useState<"OWN" | "PARTNER">("OWN");
  const [selectedVariantId, setSelectedVariantId] = React.useState(
    rows.find((r) => r.sourceType === "OWN")?.variantId ?? ""
  );
  const [qty, setQty] = React.useState("15");
  const [price, setPrice] = React.useState("649");
  const [saving, setSaving] = React.useState(false);
  const [msg, setMsg] = React.useState("");

  const filtered = rows.filter((r) => r.sourceType === tab);
  const ownOptions = rows.filter((r) => r.sourceType === "OWN");

  async function saveOwnStock(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    const res = await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        variantId: selectedVariantId,
        availableQty: Number(qty),
        sellingPrice: Number(price),
        isActive: true,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setMsg(data.error ?? "Update failed.");
      return;
    }
    setMsg("OWN nursery inventory updated & movement logged.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#173D2B]">
          Separated Inventory Management (Own vs Partner)
        </h1>
        <p className="text-sm text-[#777F75]">
          Own Chhatarpur nursery inventory and Partner nursery stock are
          strictly separated and audited via InventoryMovements.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Update Own Nursery Stock</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveOwnStock} className="grid gap-4 sm:grid-cols-4 items-end">
            <div className="sm:col-span-2">
              <Select
                label="Variant (OWN Nursery)"
                value={selectedVariantId}
                onChange={(e) => {
                  const vid = e.target.value;
                  setSelectedVariantId(vid);
                  const found = ownOptions.find((o) => o.variantId === vid);
                  if (found) {
                    setQty(String(found.availableQty));
                    setPrice(String(found.sellingPrice));
                  }
                }}
              >
                {ownOptions.map((o) => (
                  <option key={o.id} value={o.variantId}>
                    {o.productName} — {o.variantName} ({o.sku})
                  </option>
                ))}
              </Select>
            </div>
            <Input
              label="Available Qty"
              type="number"
              min={0}
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
            <Input
              label="Selling Price (₹)"
              type="number"
              min={1}
              step="0.01"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
            <div className="sm:col-span-4 flex items-center gap-3">
              <Button type="submit" loading={saving}>
                Update OWN Stock
              </Button>
              {msg ? (
                <span className="text-xs font-medium text-[#2E7D4F]">
                  {msg}
                </span>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <Button
          size="sm"
          variant={tab === "OWN" ? "primary" : "outline"}
          onClick={() => setTab("OWN")}
        >
          Own Nursery Inventory ({rows.filter((r) => r.sourceType === "OWN").length})
        </Button>
        <Button
          size="sm"
          variant={tab === "PARTNER" ? "primary" : "outline"}
          onClick={() => setTab("PARTNER")}
        >
          Partner Inventories ({rows.filter((r) => r.sourceType === "PARTNER").length})
        </Button>
      </div>

      <DataTable
        data={filtered}
        keyField={(r) => r.id}
        searchPlaceholder="Search SKU, plant, or nursery..."
        searchFilter={(r, q) =>
          `${r.productName} ${r.sku} ${r.sourceName}`.toLowerCase().includes(q)
        }
        columns={[
          {
            key: "product",
            header: "Product & SKU",
            sortable: true,
            sortValue: (r) => r.productName,
            render: (r) => (
              <div>
                <p className="font-semibold text-[#173D2B]">{r.productName}</p>
                <p className="text-xs text-[#777F75]">
                  {r.variantName} • <span className="font-mono">{r.sku}</span>
                </p>
              </div>
            ),
          },
          {
            key: "source",
            header: "Source",
            render: (r) => (
              <Badge variant={r.sourceType === "OWN" ? "forest" : "sage"}>
                {r.sourceName}
              </Badge>
            ),
          },
          {
            key: "qty",
            header: "Available / Reserved",
            sortable: true,
            sortValue: (r) => r.availableQty,
            render: (r) => (
              <span className="text-xs">
                <strong>{r.availableQty}</strong> avail ({r.reservedQty} reserved)
              </span>
            ),
          },
          {
            key: "price",
            header: "Price",
            render: (r) => formatINR(r.sellingPrice),
          },
        ]}
      />
    </div>
  );
}
