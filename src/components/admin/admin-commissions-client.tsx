"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Select } from "@/components/ui";
import { formatDateIN, formatINR } from "@/lib/utils";

interface RuleRow {
  id: string;
  name: string;
  commissionPct: string;
  isDefault: boolean;
  partnerName: string | null;
  categoryName: string | null;
}

interface UnsettledPartner {
  partnerId: string;
  businessName: string;
  eligibleCount: number;
  netPayable: number;
}

interface SettlementRow {
  id: string;
  settlementRef: string;
  partnerName: string;
  grossTotal: number;
  commissionTotal: number;
  netPayable: number;
  status: string;
  utrNumber: string | null;
  createdAt: string;
}

export function AdminCommissionsClient({
  rules,
  unsettledPartners,
  settlements,
}: {
  rules: RuleRow[];
  unsettledPartners: UnsettledPartner[];
  settlements: SettlementRow[];
}) {
  const router = useRouter();
  const [ruleName, setRuleName] = React.useState("");
  const [pct, setPct] = React.useState("15");
  const [isDefault, setIsDefault] = React.useState(false);

  const [selectedPartnerId, setSelectedPartnerId] = React.useState(
    unsettledPartners[0]?.partnerId ?? ""
  );
  const [utr, setUtr] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState("");

  async function createRule(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/admin/commissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_RULE",
        name: ruleName,
        commissionPct: Number(pct),
        isDefault,
      }),
    });
    setBusy(false);
    if (res.ok) {
      setRuleName("");
      setMsg("Commission rule saved.");
      router.refresh();
    }
  }

  async function processSettlement(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPartnerId) return;
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/admin/commissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_SETTLEMENT",
        partnerId: selectedPartnerId,
        utrNumber: utr,
        markPaid: true,
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMsg(data.error ?? "Settlement failed.");
      return;
    }
    setUtr("");
    setMsg("Partner settlement created & marked PAID.");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#173D2B]">
          Commission Rules &amp; Partner Settlements
        </h1>
        <p className="text-sm text-[#777F75]">
          Configure marketplace margin percentages and batch-settle eligible
          delivered partner payouts with UTR tracking.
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
            <CardTitle className="text-base">Process Partner Settlement</CardTitle>
          </CardHeader>
          <CardContent>
            {unsettledPartners.length === 0 ? (
              <p className="text-sm text-[#777F75]">
                No eligible unsettled partner commissions right now.
              </p>
            ) : (
              <form onSubmit={processSettlement} className="space-y-4">
                <Select
                  label="Partner With Eligible Payouts"
                  value={selectedPartnerId}
                  onChange={(e) => setSelectedPartnerId(e.target.value)}
                >
                  {unsettledPartners.map((p) => (
                    <option key={p.partnerId} value={p.partnerId}>
                      {p.businessName} — {p.eligibleCount} order(s) (
                      {formatINR(p.netPayable)})
                    </option>
                  ))}
                </Select>
                <Input
                  label="Bank UTR / Reference Number"
                  required
                  placeholder="UTR20261208001"
                  value={utr}
                  onChange={(e) => setUtr(e.target.value)}
                />
                <Button type="submit" loading={busy}>
                  Generate &amp; Mark Paid
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add Commission Rule</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={createRule} className="space-y-3">
              <Input
                label="Rule Name"
                required
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
              />
              <div className="flex items-end gap-4">
                <div className="flex-1">
                  <Input
                    label="Commission %"
                    type="number"
                    step="0.5"
                    min={0}
                    max={50}
                    required
                    value={pct}
                    onChange={(e) => setPct(e.target.value)}
                  />
                </div>
                <label className="flex items-center gap-2 pb-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                    className="accent-[#173D2B]"
                  />
                  Set Default
                </label>
              </div>
              <Button type="submit" variant="secondary" loading={busy}>
                Save Rule
              </Button>
            </form>

            <div className="divide-y divide-[#E5E9E1] border-t border-[#E5E9E1] pt-3 text-xs">
              {rules.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between py-2"
                >
                  <div>
                    <p className="font-semibold text-[#173D2B]">{r.name}</p>
                    <p className="text-[#777F75]">
                      {r.partnerName ?? r.categoryName ?? "All Partners"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {r.isDefault ? <Badge variant="forest">Default</Badge> : null}
                    <span className="font-bold">{r.commissionPct}%</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Settlement History</CardTitle>
        </CardHeader>
        <CardContent>
          {settlements.length === 0 ? (
            <p className="text-sm text-[#777F75]">No settlements recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#E5E9E1] text-sm">
              {settlements.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div>
                    <p className="font-semibold text-[#173D2B]">
                      {s.settlementRef} — {s.partnerName}
                    </p>
                    <p className="text-xs text-[#777F75]">
                      Gross {formatINR(s.grossTotal)} − Commission{" "}
                      {formatINR(s.commissionTotal)} • UTR:{" "}
                      {s.utrNumber ?? "N/A"} • {formatDateIN(s.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={s.status === "PAID" ? "success" : "accent"}>
                      {s.status}
                    </Badge>
                    <span className="font-bold">
                      {formatINR(s.netPayable)}
                    </span>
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
