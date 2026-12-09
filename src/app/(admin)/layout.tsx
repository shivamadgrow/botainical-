import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?redirect=/admin");
  }
  if (user.roleCode !== "ADMIN" && user.roleCode !== "SUPER_ADMIN") {
    redirect("/");
  }

  return (
    <AdminShell adminName={user.fullName} roleCode={user.roleCode}>
      {children}
    </AdminShell>
  );
}
