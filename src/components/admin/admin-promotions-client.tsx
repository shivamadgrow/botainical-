"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Select, Textarea } from "@/components/ui";

interface CouponRow {
  id: string;
  code: string;
  description: string;
  discountType: string;
  discountValue: string;
  minOrderAmount: string;
  usedCount: number;
  isActive: boolean;
}

interface BannerRow {
  id: string;
  title: string;
  placement: string;
  isActive: boolean;
}

interface ReviewRow {
  id: string;
  productName: string;
  authorName: string;
  rating: number;
  comment: string;
  isApproved: boolean;
}

export function AdminPromotionsClient({
  coupons,
  banners,
  reviews,
}: {
  coupons: CouponRow[];
  banners: BannerRow[];
  reviews: ReviewRow[];
}) {
  const router = useRouter();
  const [code, setCode] = React.useState("");
  const [desc, setDesc] = React.useState("");
  const [discountType, setDiscountType] = React.useState("PERCENTAGE");
  const [discountValue, setDiscountValue] = React.useState("10");
  const [minOrder, setMinOrder] = React.useState("499");

  const [artTitle, setArtTitle] = React.useState("");
  const [artCategory, setArtCategory] = React.useState("Seasonal Care");
  const [artExcerpt, setArtExcerpt] = React.useState("");
  const [artContent, setArtContent] = React.useState("");

  const [msg, setMsg] = React.useState("");

  async function createCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_COUPON",
        code,
        description: desc,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: Number(minOrder),
      }),
    });
    if (res.ok) {
      setCode("");
      setDesc("");
      setMsg("Coupon created.");
      router.refresh();
    }
  }

  async function toggleCoupon(c: CouponRow) {
    await fetch("/api/admin/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "TOGGLE_COUPON",
        id: c.id,
        isActive: !c.isActive,
      }),
    });
    router.refresh();
  }

  async function createArticle(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_ARTICLE",
        title: artTitle,
        category: artCategory,
        excerpt: artExcerpt,
        content: artContent,
      }),
    });
    if (res.ok) {
      setArtTitle("");
      setArtExcerpt("");
      setArtContent("");
      setMsg("Plant care article published.");
      router.refresh();
    }
  }

  async function moderateReview(reviewId: string, isApproved: boolean) {
    await fetch("/api/admin/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "MODERATE_REVIEW", reviewId, isApproved }),
    });
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#173D2B]">
          Coupons, CMS Content &amp; Review Moderation
        </h1>
        <p className="text-sm text-[#777F75]">
          Manage promotional codes, banners, Delhi NCR care articles, and
          verified customer review approvals.
        </p>
      </div>

      {msg ? (
        <p className="rounded-md bg-[#EAF5EE] p-3 text-xs font-medium text-[#2E7D4F]">
          {msg}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Coupons &amp; Promotions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={createCoupon} className="space-y-3 border-b border-[#E5E9E1] pb-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Coupon Code"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                />
                <Select
                  label="Type"
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value)}
                >
                  <option value="PERCENTAGE">Percentage (%)</option>
                  <option value="FLAT">Flat (₹)</option>
                </Select>
                <Input
                  label="Value"
                  type="number"
                  required
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                />
                <Input
                  label="Min Order (₹)"
                  type="number"
                  required
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value)}
                />
              </div>
              <Input
                label="Description"
                required
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
              />
              <Button type="submit" size="sm">
                Create Coupon
              </Button>
            </form>

            <div className="divide-y divide-[#E5E9E1] text-xs">
              {coupons.map((c) => (
                <div key={c.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-mono font-semibold text-[#173D2B]">
                      {c.code} ({c.discountValue}
                      {c.discountType === "PERCENTAGE" ? "%" : "₹"})
                    </p>
                    <p className="text-[#777F75]">
                      {c.description} • Used {c.usedCount}×
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={c.isActive ? "outline" : "primary"}
                    onClick={() => void toggleCoupon(c)}
                  >
                    {c.isActive ? "Disable" : "Enable"}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Publish Plant Care Article</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={createArticle} className="space-y-3">
              <Input
                label="Title"
                required
                value={artTitle}
                onChange={(e) => setArtTitle(e.target.value)}
              />
              <Input
                label="Category"
                required
                value={artCategory}
                onChange={(e) => setArtCategory(e.target.value)}
              />
              <Input
                label="Short Excerpt"
                required
                value={artExcerpt}
                onChange={(e) => setArtExcerpt(e.target.value)}
              />
              <Textarea
                label="Article Body"
                required
                value={artContent}
                onChange={(e) => setArtContent(e.target.value)}
              />
              <Button type="submit" size="sm" variant="secondary">
                Publish Guide
              </Button>
            </form>

            <div className="border-t border-[#E5E9E1] pt-3 text-xs">
              <p className="font-semibold text-[#173D2B] mb-2">
                Active Homepage Banners ({banners.length})
              </p>
              {banners.map((b) => (
                <p key={b.id} className="text-[#777F75]">
                  • [{b.placement}] {b.title}
                </p>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Verified Customer Reviews Moderation ({reviews.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#777F75]">
              No customer reviews submitted yet. Verified reviews appear here
              once delivered customers submit feedback.
            </p>
          ) : (
            <div className="divide-y divide-[#E5E9E1] text-sm">
              {reviews.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-semibold text-[#173D2B]">
                      {r.productName} — {r.rating}/5 by {r.authorName}
                    </p>
                    <p className="text-xs text-[#777F75]">{r.comment}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={r.isApproved ? "success" : "accent"}>
                      {r.isApproved ? "Approved" : "Pending"}
                    </Badge>
                    <Button
                      size="sm"
                      variant={r.isApproved ? "outline" : "primary"}
                      onClick={() => void moderateReview(r.id, !r.isApproved)}
                    >
                      {r.isApproved ? "Hide" : "Approve"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
