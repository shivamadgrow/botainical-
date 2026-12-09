"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, DataTable, Input, Select } from "@/components/ui";
import { formatINR } from "@/lib/utils";

interface PartnerInvRow {
  id: string;
  variantId: string;
  productName: string;
  variantName: string;
  sku: string;
  availableQty: number;
  reservedQty: number;
  sellingPrice: number;
  isActive: boolean;
}

interface CatalogVariantOption {
  variantId: string;
  label: string;
  defaultPrice: number;
}

export function PartnerInventoryClient({
  inventories,
  catalogVariants,
}: {
  inventories: PartnerInvRow[];
  catalogVariants: CatalogVariantOption[];
}) {
  const router = useRouter();
  const [selectedVariantId, setSelectedVariantId] = React.useState(
    catalogVariants[0]?.variantId ?? ""
  );
  const [qty, setQty] = React.useState("10");
  const [price, setPrice] = React.useState(
    String(catalogVariants[0]?.defaultPrice ?? 499)
  );
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState("");

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    const res = await fetch("/api/partner/inventory", {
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
      setMessage(data.error ?? "Failed to update inventory.");
      return;
    }
    setMessage("Partner stock & price saved.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#173D2B]">
          Partner Products &amp; Stock
        </h1>
        <p className="text-sm text-[#777F75]">
          Manage your nursery&apos;s stock quantities and selling prices. Your
          records are completely isolated from our own nursery and other
          partners.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add / Update SKU Stock</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-4 items-end">
            <div className="sm:col-span-2">
              <Select
                label="Catalog Product Variant"
                value={selectedVariantId}
                onChange={(e) => {
                  const vid = e.target.value;
                  setSelectedVariantId(vid);
                  const found = catalogVariants.find((v) => v.variantId === vid);
                  if (found) setPrice(String(found.defaultPrice));
                }}
              >
                {catalogVariants.map((v) => (
                  <option key={v.variantId} value={v.variantId}>
                    {v.label}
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
                Save Partner Stock
              </Button>
              {message ? (
                <span className="text-xs font-medium text-[#2E7D4F]">
                  {message}
                </span>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <DataTable
        data={inventories}
        keyField={(r) => r.id}
        searchPlaceholder="Search SKU or plant name..."
        searchFilter={(r, q) =>
          `${r.productName} ${r.variantName} ${r.sku}`.toLowerCase().includes(q)
        }
        columns={[
          {
            key: "product",
            header: "Product & Variant",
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
            key: "available",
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
            sortable: true,
            sortValue: (r) => r.sellingPrice,
            render: (r) => formatINR(r.sellingPrice),
          },
          {
            key: "status",
            header: "Status",
            render: (r) => (
              <Badge variant={r.isActive ? "success" : "outline"}>
                {r.isActive ? "Active" : "Paused"}
              </Badge>
            ),
          },
          {
            key: "edit",
            header: "Quick Load",
            render: (r) => (
              <button
                type="button"
                onClick={() => {
                  setSelectedVariantId(r.variantId);
                  setQty(String(r.availableQty));
                  setPrice(String(r.sellingPrice));
                }}
                className="text-xs font-semibold text-[#356B45] hover:underline cursor-pointer"
              >
                Edit
              </button>
            ),
          },
        ]}
      />
    </div>
  );
}
