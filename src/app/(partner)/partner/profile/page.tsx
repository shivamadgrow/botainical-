import { ensureDbReady } from "@/lib/db/prisma";
import { requireApprovedPartner } from "@/lib/auth/guards";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PartnerProfilePage() {
  const { partnerId } = await requireApprovedPartner();
  const db = await ensureDbReady();

  const partner = await db.partner.findUniqueOrThrow({
    where: { id: partnerId },
    include: { documents: true },
  });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-[#173D2B]">
        Nursery Business Profile
      </h1>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Business Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <strong>Business Name:</strong> {partner.businessName}
            </p>
            <p>
              <strong>Owner:</strong> {partner.ownerName}
            </p>
            <p>
              <strong>Mobile:</strong> {partner.mobile}
            </p>
            <p>
              <strong>Email:</strong> {partner.email}
            </p>
            <p>
              <strong>Address:</strong> {partner.addressLine}, {partner.city},{" "}
              {partner.state} — {partner.pincode}
            </p>
            <p>
              <strong>Daily Order Capacity:</strong> {partner.dailyOrderCapacity}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Bank &amp; Verification Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <strong>Account Holder:</strong>{" "}
              {partner.bankAccountHolder ?? "Configured"}
            </p>
            <p>
              <strong>Account Number:</strong>{" "}
              {partner.bankAccountLast4
                ? `•••• •••• ${partner.bankAccountLast4}`
                : "On file"}
            </p>
            <p>
              <strong>IFSC:</strong> {partner.bankIfsc ?? "On file"}
            </p>
            <p>
              <strong>GST / PAN:</strong> {partner.gstNumber ?? "N/A"} /{" "}
              {partner.panNumber ?? "N/A"}
            </p>
            <div className="pt-2">
              <p className="mb-1.5 text-xs font-semibold uppercase text-[#777F75]">
                Uploaded Documents ({partner.documents.length})
              </p>
              {partner.documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between text-xs py-1"
                >
                  <span>
                    {doc.docType} — {doc.fileName}
                  </span>
                  <Badge variant={doc.verified ? "success" : "sage"}>
                    {doc.verified ? "Verified" : "Stored Privately"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
