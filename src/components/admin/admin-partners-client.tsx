"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, DataTable, Input } from "@/components/ui";

interface PartnerRow {
  id: string;
  businessName: string;
  ownerName: string;
  email: string;
  mobile: string;
  city: string;
  pincode: string;
  status: string;
  priorityScore: number;
  commissionOverridePct: string | null;
  servicePincodeCount: number;
  documents: Array<{ id: string; docType: string; fileName: string; storagePath: string }>;
}

export function AdminPartnersClient({ partners }: { partners: PartnerRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [reasons, setReasons] = React.useState<Record<string, string>>({});

  const filtered = React.useMemo(
    () =>
      statusFilter === "ALL"
        ? partners
        : partners.filter((p) => p.status === statusFilter),
    [partners, statusFilter]
  );

  async function updatePartner(
    partnerId: string,
    status: "APPROVED" | "REJECTED" | "SUSPENDED" | "DEACTIVATED"
  ) {
    setBusyId(partnerId);
    await fetch("/api/admin/partners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partnerId,
        status,
        rejectionReason: reasons[partnerId] || undefined,
      }),
    });
    setBusyId(null);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#173D2B]">
          Partner Applications &amp; Approved Nurseries
        </h1>
        <p className="text-sm text-[#777F75]">
          Review private verification documents, approve or reject applicants,
          and manage active partner status.
        </p>
      </div>

      <DataTable
        data={filtered}
        keyField={(r) => r.id}
        searchPlaceholder="Search nursery name, city, or email..."
        searchFilter={(r, q) =>
          `${r.businessName} ${r.ownerName} ${r.city} ${r.email}`
            .toLowerCase()
            .includes(q)
        }
        filterSlot={
          <div className="flex flex-wrap gap-1.5">
            {["ALL", "PENDING", "APPROVED", "REJECTED", "SUSPENDED"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  statusFilter === st
                    ? "bg-[#173D2B] text-white"
                    : "border border-[#E5E9E1] bg-white text-[#202820]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        }
        columns={[
          {
            key: "business",
            header: "Nursery & Owner",
            sortable: true,
            sortValue: (r) => r.businessName,
            render: (r) => (
              <div className="space-y-1">
                <p className="font-semibold text-[#173D2B]">{r.businessName}</p>
                <p className="text-xs text-[#777F75]">
                  {r.ownerName} • {r.mobile} • {r.city} ({r.pincode})
                </p>
                {r.documents.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {r.documents.map((d) => (
                      <a
                        key={d.id}
                        href={`/api/admin/partner-documents/file?path=${encodeURIComponent(
                          d.storagePath
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded border border-[#E5E9E1] bg-[#EDF3E9] px-2 py-0.5 text-[11px] font-medium text-[#173D2B] hover:underline"
                      >
                        {d.docType}
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>
            ),
          },
          {
            key: "coverage",
            header: "Pincodes & Priority",
            render: (r) => (
              <div className="text-xs">
                <p>{r.servicePincodeCount} pincode(s)</p>
                <p className="text-[#777F75]">Priority: {r.priorityScore}</p>
              </div>
            ),
          },
          {
            key: "status",
            header: "Status",
            sortable: true,
            sortValue: (r) => r.status,
            render: (r) => (
              <Badge
                variant={
                  r.status === "APPROVED"
                    ? "success"
                    : r.status === "PENDING"
                    ? "accent"
                    : "danger"
                }
              >
                {r.status}
              </Badge>
            ),
          },
          {
            key: "actions",
            header: "Review Actions",
            render: (r) => (
              <div className="space-y-2">
                {r.status === "PENDING" ? (
                  <Input
                    placeholder="Rejection reason (if rejecting)"
                    value={reasons[r.id] ?? ""}
                    onChange={(e) =>
                      setReasons((prev) => ({
                        ...prev,
                        [r.id]: e.target.value,
                      }))
                    }
                  />
                ) : null}
                <div className="flex flex-wrap gap-1.5">
                  {r.status !== "APPROVED" ? (
                    <Button
                      size="sm"
                      loading={busyId === r.id}
                      onClick={() => void updatePartner(r.id, "APPROVED")}
                    >
                      Approve
                    </Button>
                  ) : null}
                  {r.status === "PENDING" ? (
                    <Button
                      size="sm"
                      variant="danger"
                      loading={busyId === r.id}
                      onClick={() => void updatePartner(r.id, "REJECTED")}
                    >
                      Reject
                    </Button>
                  ) : null}
                  {r.status === "APPROVED" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      loading={busyId === r.id}
                      onClick={() => void updatePartner(r.id, "SUSPENDED")}
                    >
                      Suspend
                    </Button>
                  ) : null}
                </div>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
