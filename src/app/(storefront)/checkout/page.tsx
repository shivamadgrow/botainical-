import { redirect } from "next/navigation";
import { ensureDbReady } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { CheckoutClient } from "@/components/storefront/checkout-client";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?redirect=/checkout");
  }

  const db = await ensureDbReady();
  const addresses = await db.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return (
    <CheckoutClient
      savedAddresses={addresses}
      defaultName={user.fullName}
      defaultPhone={user.phone ?? ""}
    />
  );
}
