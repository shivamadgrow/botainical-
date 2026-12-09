"use client";

import * as React from "react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/ui";

export function ProfileFormClient({
  initialName,
  initialPhone,
  initialPincode,
  email,
}: {
  initialName: string;
  initialPhone: string;
  initialPincode: string;
  email: string;
}) {
  const [fullName, setFullName] = React.useState(initialName);
  const [phone, setPhone] = React.useState(initialPhone);
  const [preferredPincode, setPreferredPincode] = React.useState(initialPincode);
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, phone, preferredPincode }),
    });
    const data = await res.json();
    setSaving(false);
    setNotice(
      res.ok
        ? { ok: true, text: "Profile updated successfully." }
        : { ok: false, text: data.error ?? "Update failed." }
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile Settings</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="max-w-md space-y-4">
          <Input label="Email Address" value={email} disabled />
          <Input
            label="Full Name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
          <Input
            label="Mobile Number"
            value={phone}
            placeholder="9811112233"
            onChange={(e) => setPhone(e.target.value)}
          />
          <Input
            label="Preferred Delhi NCR Pincode"
            value={preferredPincode}
            maxLength={6}
            placeholder="110017"
            onChange={(e) =>
              setPreferredPincode(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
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
            Save Changes
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
