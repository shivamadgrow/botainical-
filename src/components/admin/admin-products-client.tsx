"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, DataTable, Input, Select, Textarea } from "@/components/ui";
import { formatINR } from "@/lib/utils";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  productCount: number;
}

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  categoryName: string;
  isPublished: boolean;
  isBestseller: boolean;
  variantCount: number;
  minPrice: number;
}

export function AdminProductsClient({
  categories,
  products,
}: {
  categories: CategoryRow[];
  products: ProductRow[];
}) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [categoryId, setCategoryId] = React.useState(categories[0]?.id ?? "");
  const [shortDescription, setShortDescription] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [sku, setSku] = React.useState("");
  const [variantName, setVariantName] = React.useState("6\" Nursery Pot");
  const [mrp, setMrp] = React.useState("699");
  const [sellingPrice, setSellingPrice] = React.useState("549");
  const [initialOwnStock, setInitialOwnStock] = React.useState("12");
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState("");

  const [catName, setCatName] = React.useState("");
  const [catDesc, setCatDesc] = React.useState("");

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId,
        name,
        shortDescription,
        description,
        sku,
        variantName,
        mrp: Number(mrp),
        sellingPrice: Number(sellingPrice),
        initialOwnStock: Number(initialOwnStock),
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setNotice(data.error ?? "Failed to create product.");
      return;
    }
    setName("");
    setShortDescription("");
    setDescription("");
    setSku("");
    setNotice("Product & variant created with OWN stock.");
    router.refresh();
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: catName, description: catDesc }),
    });
    if (res.ok) {
      setCatName("");
      setCatDesc("");
      router.refresh();
    }
  }

  async function togglePublished(p: ProductRow) {
    await fetch("/api/admin/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: p.id, isPublished: !p.isPublished }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#173D2B]">
          Products, Categories &amp; Variants
        </h1>
        <p className="text-sm text-[#777F75]">
          Create catalog items, control publish status, and manage categories.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add New Product &amp; Variant</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateProduct} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Product Name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <Select
                  label="Category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <Input
                label="Short Description"
                required
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
              />
              <Textarea
                label="Full Description"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Primary SKU"
                  required
                  placeholder="VAN-ZZ-6"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                />
                <Input
                  label="Variant Label"
                  required
                  value={variantName}
                  onChange={(e) => setVariantName(e.target.value)}
                />
                <Input
                  label="MRP (₹)"
                  type="number"
                  required
                  value={mrp}
                  onChange={(e) => setMrp(e.target.value)}
                />
                <Input
                  label="Selling Price (₹)"
                  type="number"
                  required
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                />
                <Input
                  label="Initial OWN Stock"
                  type="number"
                  required
                  value={initialOwnStock}
                  onChange={(e) => setInitialOwnStock(e.target.value)}
                />
              </div>
              {notice ? (
                <p className="text-xs font-medium text-[#2E7D4F]">{notice}</p>
              ) : null}
              <Button type="submit" loading={saving}>
                Create Product
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Categories ({categories.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleCreateCategory} className="space-y-3 border-b border-[#E5E9E1] pb-4">
              <Input
                label="New Category Name"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
              />
              <Input
                label="Description"
                required
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
              />
              <Button type="submit" variant="secondary" size="sm">
                Add Category
              </Button>
            </form>
            <div className="divide-y divide-[#E5E9E1] text-sm">
              {categories.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between py-2"
                >
                  <div>
                    <p className="font-semibold text-[#173D2B]">{c.name}</p>
                    <p className="text-xs text-[#777F75]">
                      /{c.slug} • {c.productCount} products
                    </p>
                  </div>
                  <Badge variant={c.isActive ? "success" : "outline"}>
                    {c.isActive ? "Active" : "Hidden"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <DataTable
        data={products}
        keyField={(r) => r.id}
        searchPlaceholder="Search products..."
        searchFilter={(r, q) =>
          `${r.name} ${r.slug} ${r.categoryName}`.toLowerCase().includes(q)
        }
        columns={[
          {
            key: "name",
            header: "Product",
            sortable: true,
            sortValue: (r) => r.name,
            render: (r) => (
              <div>
                <p className="font-semibold text-[#173D2B]">{r.name}</p>
                <p className="text-xs text-[#777F75]">
                  {r.categoryName} • {r.variantCount} variant(s)
                </p>
              </div>
            ),
          },
          {
            key: "price",
            header: "Min Price",
            sortable: true,
            sortValue: (r) => r.minPrice,
            render: (r) => formatINR(r.minPrice),
          },
          {
            key: "status",
            header: "Visibility",
            render: (r) => (
              <Badge variant={r.isPublished ? "success" : "outline"}>
                {r.isPublished ? "Published" : "Unpublished"}
              </Badge>
            ),
          },
          {
            key: "action",
            header: "Action",
            render: (r) => (
              <Button
                size="sm"
                variant="outline"
                onClick={() => void togglePublished(r)}
              >
                {r.isPublished ? "Unpublish" : "Publish"}
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}
