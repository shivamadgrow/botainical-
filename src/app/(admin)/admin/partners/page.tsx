import { ensureDbReady } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminPartnersClient } from "@/components/admin/admin-partners-client";

export const dynamic = "force-dynamic";

export default async function AdminPartnersPage() {
  await requireAdmin();
  const db = await ensureDbReady();

  const partners = await db.partner.findMany({
    where: { deletedAt: null },
    include: {
      documents: true,
      _count: { select: { servicePincodes: { where: { isActive: true } } } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  return (
    <AdminPartnersClient
      partners={partners.map((p) => ({
        id: p.id,
        businessName: p.businessName,
        ownerName: p.ownerName,
        email: p.email,
        mobile: p.mobile,
        city: p.city,
        pincode: p.pincode,
        status: p.status,
        priorityScore: p.priorityScore,
        commissionOverridePct: p.commissionOverridePct?.toString() ?? null,
        servicePincodeCount: p._count.servicePincodes,
        documents: p.documents.map((d) => ({
          id: d.id,
          docType: d.docType,
          fileName: d.fileName,
          storagePath: d.storagePath,
        })),
      }))}
    />
  );
}
