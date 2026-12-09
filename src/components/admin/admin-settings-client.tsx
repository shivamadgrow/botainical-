"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Select } from "@/components/ui";

interface UserRow {
  id: string;
  email: string;
  fullName: string;
  roleCode: string;
  isActive: boolean;
  orderCount: number;
}

interface IntegrationStatus {
  name: string;
  configured: boolean;
  detail: string;
}

export function AdminSettingsClient({
  currentUserRole,
  config,
  users,
  integrations,
}: {
  currentUserRole: string;
  config: {
    codEnabledGlobally: boolean;
    partnerAllocationMode: "AUTO_WITH_ADMIN_OVERRIDE" | "ADMIN_APPROVAL_REQUIRED";
    partnerResponseWindowMinutes: number;
  };
  users: UserRow[];
  integrations: IntegrationStatus[];
}) {
  const router = useRouter();
  const [codGlobally, setCodGlobally] = React.useState(config.codEnabledGlobally);
  const [allocMode, setAllocMode] = React.useState(config.partnerAllocationMode);
  const [slaMin, setSlaMin] = React.useState(
    String(config.partnerResponseWindowMinutes)
  );
  const [saving, setSaving] = React.useState(false);
  const [msg, setMsg] = React.useState("");

  async function saveConfig(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_CONFIG",
        codEnabledGlobally: codGlobally,
        partnerAllocationMode: allocMode,
        partnerResponseWindowMinutes: Number(slaMin),
      }),
    });
    setSaving(false);
    setMsg(res.ok ? "Marketplace settings saved." : "Update failed.");
    router.refresh();
  }

  async function changeUserRole(userId: string, roleCode: string, isActive: boolean) {
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_USER_ROLE",
        userId,
        roleCode,
        isActive,
      }),
    });
    if (!res.ok) {
      const data = await res.json();
      setMsg(data.error ?? "Role change failed.");
      return;
    }
    setMsg("User role updated.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#173D2B]">
          Customers, Staff Roles &amp; System Settings
        </h1>
        <p className="text-sm text-[#777F75]">
          Configure marketplace operational policies, review active
          integrations, and manage staff roles (Super Admin).
        </p>
      </div>

      {msg ? (
        <p className="rounded-md bg-[#EDF3E9] p-3 text-xs font-medium text-[#173D2B]">
          {msg}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Marketplace Controls</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveConfig} className="space-y-4">
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={codGlobally}
                  onChange={(e) => setCodGlobally(e.target.checked)}
                  className="accent-[#173D2B]"
                />
                Enable Cash on Delivery (for eligible Delhi NCR zones)
              </label>

              <Select
                label="Partner Allocation Mode"
                value={allocMode}
                onChange={(e) =>
                  setAllocMode(
                    e.target.value as
                      | "AUTO_WITH_ADMIN_OVERRIDE"
                      | "ADMIN_APPROVAL_REQUIRED"
                  )
                }
              >
                <option value="AUTO_WITH_ADMIN_OVERRIDE">
                  Auto-assign ranked partner (with Admin override)
                </option>
                <option value="ADMIN_APPROVAL_REQUIRED">
                  Require Admin approval before partner dispatch
                </option>
              </Select>

              <Input
                label="Partner Acceptance Window (minutes)"
                type="number"
                min={15}
                max={1440}
                value={slaMin}
                onChange={(e) => setSlaMin(e.target.value)}
              />

              <Button type="submit" loading={saving}>
                Save Settings
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">External Integrations Status</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-[#E5E9E1] text-xs">
            {integrations.map((intg) => (
              <div
                key={intg.name}
                className="flex items-center justify-between py-2.5"
              >
                <div>
                  <p className="font-semibold text-[#173D2B]">{intg.name}</p>
                  <p className="text-[#777F75]">{intg.detail}</p>
                </div>
                <Badge variant={intg.configured ? "success" : "accent"}>
                  {intg.configured ? "Configured" : "Dev / Mock Adapter"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Customers &amp; Staff Directory ({users.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-[#E5E9E1] text-sm">
          {users.map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div>
                <p className="font-semibold text-[#173D2B]">{u.fullName}</p>
                <p className="text-xs text-[#777F75]">
                  {u.email} • {u.orderCount} order(s)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="sage">{u.roleCode}</Badge>
                {currentUserRole === "SUPER_ADMIN" ? (
                  <Select
                    value={u.roleCode}
                    aria-label={`Role for ${u.email}`}
                    onChange={(e) =>
                      void changeUserRole(u.id, e.target.value, u.isActive)
                    }
                    className="w-36"
                  >
                    <option value="CUSTOMER">CUSTOMER</option>
                    <option value="PARTNER">PARTNER</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  </Select>
                ) : null}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
