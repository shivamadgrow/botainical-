import Link from "next/link";
import { redirect } from "next/navigation";
import { ensureDbReady } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { PartnerShell } from "@/components/partner/partner-shell";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function PartnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?redirect=/partner/dashboard");
  }
  if (user.roleCode !== "PARTNER" || !user.partnerId) {
    redirect("/");
  }

  const db = await ensureDbReady();
  const partner = await db.partner.findUnique({
    where: { id: user.partnerId },
    select: {
      businessName: true,
      status: true,
      rejectionReason: true,
    },
  });

  if (!partner) redirect("/");

  if (partner.status !== "APPROVED") {
    return (
      <div className="mx-auto flex min-h-screen max-w-xl items-center px-4">
        <Card className="w-full">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>{partner.businessName}</CardTitle>
              <Badge
                variant={
                  partner.status === "REJECTED" || partner.status === "SUSPENDED"
                    ? "danger"
                    : "accent"
                }
              >
                {partner.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-[#202820]">
            {partner.status === "PENDING" ? (
              <p>
                Your nursery partner application is currently under review by
                our Delhi NCR operations team. Once approved, your inventory and
                order workflows will unlock automatically.
              </p>
            ) : (
              <p>
                Your partner account is currently{" "}
                <strong>{partner.status.toLowerCase()}</strong>.
                {partner.rejectionReason
                  ? ` Reason: ${partner.rejectionReason}`
                  : ""}
              </p>
            )}
            <Link
              href="/"
              className="inline-flex h-10 items-center rounded-md bg-[#173D2B] px-5 text-sm font-medium text-white hover:bg-[#356B45]"
            >
              Return to Storefront
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <PartnerShell businessName={partner.businessName}>
      {children}
    </PartnerShell>
  );
}
