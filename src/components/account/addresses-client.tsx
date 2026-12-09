"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/ui";

interface AddressRow {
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

export function AddressesClient({ initialAddresses }: { initialAddresses: AddressRow[] }) {
  const router = useRouter();
  const [addresses, setAddresses] = React.useState(initialAddresses);
  const [label, setLabel] = React.useState("Home");
  const [recipientName, setRecipientName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [line1, setLine1] = React.useState("");
  const [city, setCity] = React.useState("New Delhi");
  const [state, setState] = React.useState("Delhi");
  const [pincode, setPincode] = React.useState("110017");
  const [isDefault, setIsDefault] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState("");

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label,
        recipientName,
        phone,
        line1,
        city,
        state,
        pincode,
        isDefault,
      }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "Failed to save address.");
      return;
    }
    setAddresses((prev) => [data.address, ...prev]);
    setRecipientName("");
    setPhone("");
    setLine1("");
    router.refresh();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/account/addresses?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Saved Delhi NCR Addresses</CardTitle>
        </CardHeader>
        <CardContent>
          {addresses.length === 0 ? (
            <p className="text-sm text-[#777F75]">No saved addresses yet.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="rounded-lg border border-[#E5E9E1] p-4 text-sm space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#173D2B]">
                      {addr.label}
                    </span>
                    <div className="flex items-center gap-2">
                      {addr.isDefault ? <Badge variant="sage">Default</Badge> : null}
                      <button
                        type="button"
                        onClick={() => void handleDelete(addr.id)}
                        className="text-[#C83E3E] hover:opacity-75 cursor-pointer"
                        aria-label="Delete address"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="font-medium">{addr.recipientName}</p>
                  <p className="text-xs text-[#777F75]">
                    {addr.line1}, {addr.city}, {addr.state} — {addr.pincode}
                  </p>
                  <p className="text-xs text-[#777F75]">Phone: {addr.phone}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Add New Address</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Label (Home / Office)"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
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
            <Input
              label="6-digit Pincode"
              required
              maxLength={6}
              value={pincode}
              onChange={(e) =>
                setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
            />
            <div className="sm:col-span-2">
              <Input
                label="Street Address"
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
              />
            </div>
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
            <label className="sm:col-span-2 flex items-center gap-2 text-xs font-medium text-[#202820] cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="accent-[#173D2B]"
              />
              Set as default delivery address
            </label>
            {error ? (
              <p className="sm:col-span-2 text-xs font-medium text-[#C83E3E]">
                {error}
              </p>
            ) : null}
            <div className="sm:col-span-2">
              <Button type="submit" loading={saving}>
                Save Address
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
