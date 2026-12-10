"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useStorefront } from "@/components/storefront/storefront-provider";
import { formatINR } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Input, Modal } from "@/components/ui";

interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

interface PreviewData {
  ok: boolean;
  pincode: string;
  codEnabled: boolean;
  isMixedSource: boolean;
  message: string;
  unavailableItems: Array<{ variantId: string; name: string; reason: string }>;
  groups: Array<{
    sourceType: "OWN" | "PARTNER";
    sourceLabel: string;
    estimatedDays: number;
    deliveryFee: number;
    subtotal: number;
    items: Array<{
      variantId: string;
      productName: string;
      variantName: string;
      quantity: number;
      unitPrice: number;
      lineTotal: number;
    }>;
  }>;
  subtotal: number;
  deliveryFee: number;
  discountAmount: number;
  totalAmount: number;
  appliedCoupon: string | null;
  couponError: string | null;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function CheckoutClient({
  savedAddresses,
  defaultName,
  defaultPhone,
}: {
  savedAddresses: SavedAddress[];
  defaultName: string;
  defaultPhone: string;
}) {
  const router = useRouter();
  const { cartItems, refreshCounts, pincode: headerPincode } = useStorefront();

  const initialAddr =
    savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0] ?? null;

  const [selectedAddressId, setSelectedAddressId] = React.useState<string>(
    initialAddr?.id ?? "NEW"
  );
  const [recipientName, setRecipientName] = React.useState(
    initialAddr?.recipientName ?? defaultName
  );
  const [phone, setPhone] = React.useState(initialAddr?.phone ?? defaultPhone);
  const [line1, setLine1] = React.useState(initialAddr?.line1 ?? "");
  const [line2, setLine2] = React.useState(initialAddr?.line2 ?? "");
  const [landmark, setLandmark] = React.useState(initialAddr?.landmark ?? "");
  const [city, setCity] = React.useState(initialAddr?.city ?? "New Delhi");
  const [state, setState] = React.useState(initialAddr?.state ?? "Delhi");
  const [pincode, setPincode] = React.useState(
    initialAddr?.pincode ?? headerPincode ?? "110017"
  );

  const [couponInput, setCouponInput] = React.useState("");
  const [appliedCoupon, setAppliedCoupon] = React.useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = React.useState<"RAZORPAY" | "COD">(
    "RAZORPAY"
  );
  const [preview, setPreview] = React.useState<PreviewData | null>(null);
  const [previewLoading, setPreviewLoading] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");

  const [mockRazorpayOrder, setMockRazorpayOrder] = React.useState<{
    orderId: string;
    orderNumber: string;
    providerOrderId: string;
    totalAmount: string;
  } | null>(null);

  function selectSavedAddress(addrId: string) {
    setSelectedAddressId(addrId);
    if (addrId === "NEW") return;
    const found = savedAddresses.find((a) => a.id === addrId);
    if (!found) return;
    setRecipientName(found.recipientName);
    setPhone(found.phone);
    setLine1(found.line1);
    setLine2(found.line2 ?? "");
    setLandmark(found.landmark ?? "");
    setCity(found.city);
    setState(found.state);
    setPincode(found.pincode);
  }

  React.useEffect(() => {
    if (!/^\d{6}$/.test(pincode) || cartItems.length === 0) {
      return;
    }
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch("/api/checkout/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            pincode,
            couponCode: appliedCoupon,
            items: cartItems.map((i) => ({
              variantId: i.variantId,
              quantity: i.quantity,
            })),
          }),
        });
        if (res.ok) {
          const data: PreviewData = await res.json();
          setPreview(data);
          if (!data.codEnabled) {
            setPaymentMethod((pm) => (pm === "COD" ? "RAZORPAY" : pm));
          }
        }
      } catch {
        // Aborted or transient error
      } finally {
        if (!controller.signal.aborted) {
          setPreviewLoading(false);
        }
      }
    })();
    return () => controller.abort();
  }, [pincode, appliedCoupon, cartItems]);

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    if (!preview?.ok) {
      setErrorMsg(preview?.message ?? "Please verify a serviceable Delhi NCR pincode.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          addressId: selectedAddressId !== "NEW" ? selectedAddressId : undefined,
          shipping: {
            recipientName,
            phone,
            line1,
            line2,
            landmark,
            city,
            state,
            pincode,
          },
          items: cartItems.map((i) => ({
            variantId: i.variantId,
            quantity: i.quantity,
          })),
          paymentMethod,
          couponCode: appliedCoupon,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Unable to create order.");
        setSubmitting(false);
        return;
      }

      if (paymentMethod === "COD") {
        await refreshCounts();
        router.push(`/account/orders/${data.orderId}`);
        return;
      }

      if (data.razorpay?.isMockMode) {
        setMockRazorpayOrder({
          orderId: data.orderId,
          orderNumber: data.orderNumber,
          providerOrderId: data.razorpay.providerOrderId,
          totalAmount: data.totalAmount,
        });
        setSubmitting(false);
        return;
      }

      // Load official Razorpay checkout script when live keys are configured
      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Failed to load Razorpay SDK"));
          document.body.appendChild(script);
        });
      }

      const rzp = new window.Razorpay!({
        key: data.razorpay.keyId,
        amount: data.razorpay.amountPaise,
        currency: "INR",
        name: "Botanic Home Delhi NCR",
        description: `Order ${data.orderNumber}`,
        order_id: data.razorpay.providerOrderId,
        handler: async (resp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verRes = await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: data.orderId,
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            }),
          });
          if (verRes.ok) {
            await refreshCounts();
            router.push(`/account/orders/${data.orderId}`);
          } else {
            setErrorMsg("Payment signature verification failed.");
          }
        },
        modal: {
          ondismiss: async () => {
            await fetch("/api/payments/razorpay/fail", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: data.orderId,
                razorpayOrderId: data.razorpay.providerOrderId,
                reason: "Checkout closed before payment completion",
              }),
            });
            setErrorMsg("Payment cancelled. Reserved stock has been released.");
          },
        },
      });
      rzp.open();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Checkout failed unexpectedly."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMockCapture() {
    if (!mockRazorpayOrder) return;
    setSubmitting(true);
    const res = await fetch("/api/payments/razorpay/mock-capture", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: mockRazorpayOrder.orderId,
        razorpayOrderId: mockRazorpayOrder.providerOrderId,
      }),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(data.error ?? "Mock payment verification failed.");
      setMockRazorpayOrder(null);
      return;
    }
    setMockRazorpayOrder(null);
    await refreshCounts();
    router.push(`/account/orders/${data.orderId}`);
  }

  async function handleMockFail() {
    if (!mockRazorpayOrder) return;
    setSubmitting(true);
    await fetch("/api/payments/razorpay/fail", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: mockRazorpayOrder.orderId,
        razorpayOrderId: mockRazorpayOrder.providerOrderId,
        reason: "Simulated payment failure in sandbox",
      }),
    });
    setSubmitting(false);
    setMockRazorpayOrder(null);
    setErrorMsg(
      "Payment failed in sandbox. Order marked PAYMENT_FAILED and reserved stock released."
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <EmptyState
          title="No items in cart to check out"
          description="Add plants or planters from our Delhi NCR catalog first."
          action={
            <Link
              href="/plants"
              className="inline-flex h-10 items-center rounded-md bg-[#173D2B] px-5 text-sm font-medium text-white hover:bg-[#356B45]"
            >
              Browse Plants
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-semibold text-[#173D2B]">
        Checkout
      </h1>
      <p className="mt-1 text-sm text-[#777F75]">
        Inventory, pincode serviceability, and prices are verified on the server
        before order confirmation.
      </p>

      <form
        onSubmit={handlePlaceOrder}
        className="mt-8 grid gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>1. Delivery Address (Delhi NCR)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {savedAddresses.length > 0 ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => selectSavedAddress(addr.id)}
                      className={`rounded-md border p-3 text-left text-xs cursor-pointer ${
                        selectedAddressId === addr.id
                          ? "border-[#173D2B] bg-[#EDF3E9]/70"
                          : "border-[#E5E9E1] bg-white"
                      }`}
                    >
                      <p className="font-semibold text-[#173D2B]">
                        {addr.label} ({addr.pincode})
                      </p>
                      <p className="mt-0.5 text-[#202820]">
                        {addr.recipientName} • {addr.line1}, {addr.city}
                      </p>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => selectSavedAddress("NEW")}
                    className={`rounded-md border border-dashed p-3 text-left text-xs cursor-pointer ${
                      selectedAddressId === "NEW"
                        ? "border-[#173D2B] bg-[#EDF3E9]/70"
                        : "border-[#E5E9E1]"
                    }`}
                  >
                    + Enter a new delivery address
                  </button>
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Recipient Name"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                />
                <Input
                  label="Mobile Number"
                  required
                  placeholder="9811112233"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <Input
                label="House / Flat / Street Address"
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Locality / Sector (Optional)"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                />
                <Input
                  label="Landmark (Optional)"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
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
                <Input
                  label="6-digit Pincode"
                  required
                  maxLength={6}
                  value={pincode}
                  onChange={(e) =>
                    setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>2. Payment Method</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <label className="flex items-start gap-3 rounded-lg border border-[#E5E9E1] p-4 cursor-pointer hover:bg-[#F4F0E6]/40">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "RAZORPAY"}
                  onChange={() => setPaymentMethod("RAZORPAY")}
                  className="mt-1 accent-[#173D2B]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-semibold text-sm text-[#173D2B]">
                    <CreditCard className="h-4 w-4" />
                    Pay Online via Razorpay (UPI, Cards, Netbanking)
                  </div>
                  <p className="mt-0.5 text-xs text-[#777F75]">
                    Instant server-verified signature confirmation. Stock is
                    held for 15 minutes during payment.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 rounded-lg border p-4 ${
                  preview?.codEnabled
                    ? "border-[#E5E9E1] cursor-pointer hover:bg-[#F4F0E6]/40"
                    : "border-[#E5E9E1] bg-[#F4F0E6]/40 opacity-60 cursor-not-allowed"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  disabled={!preview?.codEnabled}
                  checked={paymentMethod === "COD"}
                  onChange={() => setPaymentMethod("COD")}
                  className="mt-1 accent-[#173D2B]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-semibold text-sm text-[#173D2B]">
                    Cash on Delivery (COD)
                    {!preview?.codEnabled ? (
                      <Badge variant="outline">Unavailable for pincode</Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-[#777F75]">
                    Available only on eligible Delhi NCR zones configured by
                    admin.
                  </p>
                </div>
              </label>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Allocation Transparency + Totals */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Fulfilment &amp; Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {previewLoading ? (
                <p className="text-xs text-[#777F75]">
                  Checking live nursery stock and delivery allocation...
                </p>
              ) : preview ? (
                preview.ok ? (
                  <div className="space-y-3">
                    {preview.isMixedSource ? (
                      <div className="rounded-md border border-[#F5D2B2] bg-[#FDF1E6] p-3 text-xs text-[#9A5316]">
                        <strong>Multi-Nursery Delivery Notice:</strong> Your
                        order contains items fulfilled from separate sources
                        and will arrive in{" "}
                        <strong>{preview.groups.length}</strong> separate
                        deliveries.
                      </div>
                    ) : null}

                    {preview.groups.map((group, idx) => (
                      <div
                        key={`${group.sourceType}-${idx}`}
                        className="rounded-md border border-[#E5E9E1] bg-[#EDF3E9]/35 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#173D2B]">
                            <Truck className="h-3.5 w-3.5 text-[#356B45]" />
                            {group.sourceLabel}
                          </span>
                          <Badge variant="sage">
                            Est. {group.estimatedDays} day(s)
                          </Badge>
                        </div>
                        <ul className="space-y-1 text-xs text-[#202820]">
                          {group.items.map((item) => (
                            <li
                              key={item.variantId}
                              className="flex justify-between"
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
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-md border border-[#F3C5C5] bg-[#FCECEC] p-3 text-xs text-[#C83E3E]">
                    <p className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      {preview.message}
                    </p>
                    {preview.unavailableItems.map((u) => (
                      <p key={u.variantId} className="mt-1">
                        • {u.name}: {u.reason}
                      </p>
                    ))}
                  </div>
                )
              ) : null}

              {/* Coupon Box */}
              <div className="flex gap-2 border-t border-[#E5E9E1] pt-4">
                <div className="flex-1">
                  <Input
                    placeholder="Coupon code (e.g. WELCOME10)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAppliedCoupon(couponInput.trim() || null)}
                >
                  Apply
                </Button>
              </div>
              {preview?.couponError ? (
                <p className="text-xs font-medium text-[#C83E3E]">
                  {preview.couponError}
                </p>
              ) : preview?.appliedCoupon ? (
                <p className="flex items-center gap-1 text-xs font-medium text-[#2E7D4F]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Coupon {preview.appliedCoupon} applied!
                </p>
              ) : null}

              {preview?.ok ? (
                <div className="space-y-2 border-t border-[#E5E9E1] pt-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#777F75]">Subtotal</span>
                    <span>{formatINR(preview.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#777F75]">Delivery Fee</span>
                    <span>
                      {preview.deliveryFee === 0
                        ? "Free"
                        : formatINR(preview.deliveryFee)}
                    </span>
                  </div>
                  {preview.discountAmount > 0 ? (
                    <div className="flex justify-between text-[#2E7D4F]">
                      <span>Coupon Discount</span>
                      <span>−{formatINR(preview.discountAmount)}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between border-t border-[#E5E9E1] pt-3 text-base font-bold text-[#173D2B]">
                    <span>Total Payable</span>
                    <span>{formatINR(preview.totalAmount)}</span>
                  </div>
                </div>
              ) : null}

              {errorMsg ? (
                <p className="rounded-md bg-[#FCECEC] p-3 text-xs font-medium text-[#C83E3E]">
                  {errorMsg}
                </p>
              ) : null}

              <Button
                type="submit"
                size="lg"
                className="w-full"
                loading={submitting}
                disabled={!preview?.ok || previewLoading}
              >
                {paymentMethod === "COD"
                  ? "Confirm COD Order"
                  : "Proceed to Pay"}
              </Button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#777F75]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#2E7D4F]" />
                Stock is locked atomically via PostgreSQL transactions.
              </p>
            </CardContent>
          </Card>
        </div>
      </form>

      {/* Development Razorpay Sandbox Modal (when live Razorpay keys are unset) */}
      <Modal
        open={Boolean(mockRazorpayOrder)}
        onClose={() => void handleMockFail()}
        title="Razorpay Sandbox (Development Adapter)"
        description="Live Razorpay keys are not configured. Simulate verified HMAC capture or payment failure."
      >
        {mockRazorpayOrder ? (
          <div className="space-y-4 text-sm">
            <div className="rounded-md bg-[#F4F0E6] p-4 space-y-1 text-xs">
              <p>
                <strong>Order:</strong> {mockRazorpayOrder.orderNumber}
              </p>
              <p>
                <strong>Provider Order ID:</strong>{" "}
                <span className="font-mono">
                  {mockRazorpayOrder.providerOrderId}
                </span>
              </p>
              <p>
                <strong>Amount:</strong> {formatINR(mockRazorpayOrder.totalAmount)}
              </p>
            </div>
            <p className="text-xs text-[#777F75]">
              Clicking &ldquo;Verify &amp; Capture&rdquo; runs server-side HMAC-SHA256
              signature verification and commits your reserved nursery stock.
            </p>
            <div className="flex gap-3">
              <Button
                onClick={handleMockCapture}
                loading={submitting}
                className="flex-1"
              >
                Verify &amp; Capture Payment
              </Button>
              <Button
                variant="danger"
                onClick={handleMockFail}
                loading={submitting}
              >
                Simulate Failure
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
