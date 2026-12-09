import { cookies } from "next/headers";
import { StorefrontProvider } from "@/components/storefront/storefront-provider";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { getSessionUser } from "@/lib/auth/session";
import { PINCODE_COOKIE_NAME } from "@/lib/auth/constants";

export default async function StorefrontLayout({
  children,
}: LayoutProps<"/">) {
  const [cookieStore, sessionUser] = await Promise.all([
    cookies(),
    getSessionUser(),
  ]);
  const initialPincode = cookieStore.get(PINCODE_COOKIE_NAME)?.value ?? "";

  return (
    <StorefrontProvider initialPincode={initialPincode}>
      <SiteHeader
        userRole={sessionUser?.roleCode ?? null}
        userName={sessionUser?.fullName ?? null}
      />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </StorefrontProvider>
  );
}
