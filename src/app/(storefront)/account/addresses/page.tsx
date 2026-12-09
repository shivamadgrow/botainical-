import { redirect } from "next/navigation";
import { ensureDbReady } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { AccountShell } from "@/components/account/account-shell";
import { AddressesClient } from "@/components/account/addresses-client";

export const dynamic = "force-dynamic";

export default async function AccountAddressesPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?redirect=/account/addresses");

  const db = await ensureDbReady();
  const addresses = await db.address.findMany({
    where: { userId: user.id },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
  });

  return (
    <AccountShell userName={user.fullName} userEmail={user.email}>
      <AddressesClient initialAddresses={addresses} />
    </AccountShell>
  );
}
