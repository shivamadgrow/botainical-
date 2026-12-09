"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Select } from "@/components/ui";

interface PincodeOption {
  code: string;
  areaName: string;
  city: string;
}

export function PartnerRegisterForm({
  availablePincodes,
}: {
  availablePincodes: PincodeOption[];
}) {
  const router = useRouter();
  const [selectedPincodes, setSelectedPincodes] = React.useState<string[]>(
    availablePincodes.slice(0, 2).map((p) => p.code)
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState("");

  function togglePincode(code: string) {
    setSelectedPincodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (selectedPincodes.length === 0) {
      setError("Select at least one serviceable Delhi NCR pincode.");
      return;
    }

    const fd = new FormData(e.currentTarget);
    selectedPincodes.forEach((pin) => fd.append("serviceablePincodes", pin));

    setSubmitting(true);
    const res = await fetch("/api/partner/register", {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setError(data.error ?? "Unable to submit application.");
      return;
    }

    router.push("/partner/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>1. Nursery &amp; Owner Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Input name="businessName" label="Nursery / Business Name" required />
          <Input name="ownerName" label="Owner Full Name" required />
          <Input name="mobile" label="Mobile Number" placeholder="9810220011" required />
          <Input name="email" type="email" label="Business Email" required />
          <Input
            name="password"
            type="password"
            label="Portal Password (min 8 chars)"
            required
          />
          <Select
            name="businessType"
            label="Business Type"
            options={[
              { value: "Proprietorship Nursery", label: "Proprietorship Nursery" },
              { value: "Partnership Nursery", label: "Partnership Nursery" },
              { value: "Private Limited", label: "Private Limited" },
              { value: "Wholesale & Retail Nursery", label: "Wholesale & Retail Nursery" },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>2. Location &amp; Serviceable Delhi NCR Pincodes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input name="addressLine" label="Nursery Street Address" required />
          <div className="grid gap-4 sm:grid-cols-3">
            <Input name="city" label="City" defaultValue="Gurugram" required />
            <Input name="state" label="State" defaultValue="Haryana" required />
            <Input name="pincode" label="Nursery Pincode" maxLength={6} required />
          </div>
          <Input
            name="dailyOrderCapacity"
            type="number"
            min={1}
            max={500}
            defaultValue={25}
            label="Daily Fulfilment Order Capacity"
          />

          <div>
            <p className="mb-2 text-sm font-medium text-[#202820]">
              Select Serviceable Pincodes You Can Deliver To
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {availablePincodes.map((p) => {
                const checked = selectedPincodes.includes(p.code);
                return (
                  <label
                    key={p.code}
                    className={`flex items-center gap-2 rounded-md border p-2.5 text-xs cursor-pointer ${
                      checked
                        ? "border-[#173D2B] bg-[#EDF3E9]/70 font-medium"
                        : "border-[#E5E9E1]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePincode(p.code)}
                      className="accent-[#173D2B]"
                    />
                    <span>
                      <strong>{p.code}</strong> — {p.areaName} ({p.city})
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>3. Verification Documents &amp; Bank Settlement</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-xs text-[#777F75]">
            Verification documents and bank account details are stored privately
            and restricted strictly to authorized finance/admin reviewers.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input name="gstNumber" label="GST Number (Optional)" />
            <Input name="panNumber" label="PAN Number (Optional)" />
            <Input
              name="bankAccountHolder"
              label="Bank Account Holder Name"
              required
            />
            <Input
              name="bankAccountNumber"
              label="Bank Account Number"
              required
            />
            <Input
              name="bankIfsc"
              label="IFSC Code"
              placeholder="HDFC0001204"
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#202820]">
                Nursery Photo (JPG/PNG, max 5MB)
              </label>
              <input
                type="file"
                name="nurseryPhoto"
                accept="image/jpeg,image/png,image/webp"
                className="block w-full text-xs text-[#777F75] file:mr-3 file:rounded-md file:border file:border-[#E5E9E1] file:bg-[#EDF3E9] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#173D2B]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#202820]">
                Business / Address Verification Document (PDF/Image, max 5MB)
              </label>
              <input
                type="file"
                name="verificationDoc"
                accept="application/pdf,image/jpeg,image/png"
                className="block w-full text-xs text-[#777F75] file:mr-3 file:rounded-md file:border file:border-[#E5E9E1] file:bg-[#EDF3E9] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#173D2B]"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {error ? (
        <p className="rounded-md bg-[#FCECEC] p-3 text-xs font-medium text-[#C83E3E]">
          {error}
        </p>
      ) : null}

      <Button type="submit" size="lg" loading={submitting}>
        Submit Partner Application
      </Button>
    </form>
  );
}
