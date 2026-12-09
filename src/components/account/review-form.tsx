"use client";

import * as React from "react";
import { Button, Input, Select, Textarea } from "@/components/ui";

export function OrderReviewForm({
  orderId,
  products,
}: {
  orderId: string;
  products: Array<{ productId: string; productName: string }>;
}) {
  const [productId, setProductId] = React.useState(products[0]?.productId ?? "");
  const [rating, setRating] = React.useState(5);
  const [title, setTitle] = React.useState("");
  const [comment, setComment] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<{ ok: boolean; text: string } | null>(null);

  if (products.length === 0) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, productId, rating, title, comment }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setNotice({ ok: false, text: data.error ?? "Failed to submit review." });
      return;
    }
    setNotice({
      ok: true,
      text: "Review submitted! It will appear on the product page after admin verification.",
    });
    setTitle("");
    setComment("");
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Item Purchased"
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
        >
          {products.map((p) => (
            <option key={p.productId} value={p.productId}>
              {p.productName}
            </option>
          ))}
        </Select>
        <Select
          label="Rating"
          value={String(rating)}
          onChange={(e) => setRating(Number(e.target.value))}
        >
          <option value="5">5 — Excellent condition</option>
          <option value="4">4 — Good</option>
          <option value="3">3 — Average</option>
          <option value="2">2 — Below expectations</option>
          <option value="1">1 — Poor</option>
        </Select>
      </div>
      <Input
        label="Headline (Optional)"
        placeholder="Healthy foliage and careful packing"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <Textarea
        label="Your Review"
        required
        placeholder="Share how the plant arrived and settled in..."
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      {notice ? (
        <p
          className={`text-xs font-medium ${
            notice.ok ? "text-[#2E7D4F]" : "text-[#C83E3E]"
          }`}
        >
          {notice.text}
        </p>
      ) : null}
      <Button type="submit" loading={saving}>
        Submit Verified Review
      </Button>
    </form>
  );
}
