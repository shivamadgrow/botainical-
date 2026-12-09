import { redirect } from "next/navigation";
import { ensureDbReady } from "@/lib/db/prisma";
import { getSessionUser } from "@/lib/auth/session";
import { AccountShell } from "@/components/account/account-shell";
import { ProfileFormClient } from "@/components/account/profile-form";

export const dynamic = "force-dynamic";

export default async function AccountProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?redirect=/account/profile");

  const db = await ensureDbReady();
  const profile = await db.userProfile.findUnique({
    where: { userId: user.id },
  });

  return (
    <AccountShell userName={user.fullName} userEmail={user.email}>
      <ProfileFormClient
        email={user.email}
        initialName={profile?.fullName ?? user.fullName}
        initialPhone={profile?.phone ?? ""}
        initialPincode={profile?.preferredPincode ?? ""}
      />
    </AccountShell>
  );
}
