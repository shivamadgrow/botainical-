"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Heart, LogOut, MapPin, Package, User } from "lucide-react";

const LINKS = [
  { href: "/account", label: "Overview", icon: User },
  { href: "/account/orders", label: "My Orders", icon: Package },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account/profile", label: "Profile Settings", icon: User },
];

export function AccountShell({
  userName,
  userEmail,
  children,
}: {
  userName: string;
  userEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <div className="rounded-lg border border-[#E5E9E1] bg-[#EDF3E9]/45 p-5 space-y-4">
            <div className="border-b border-[#E5E9E1] pb-4">
              <p className="font-serif text-lg font-semibold text-[#173D2B]">
                {userName}
              </p>
              <p className="text-xs text-[#777F75]">{userEmail}</p>
            </div>
            <nav className="space-y-1 text-sm">
              {LINKS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/account"
                    ? pathname === "/account"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 rounded-md px-3 py-2 font-medium transition-colors ${
                      active
                        ? "bg-[#173D2B] text-white"
                        : "text-[#202820] hover:bg-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left font-medium text-[#C83E3E] hover:bg-white cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </nav>
          </div>
        </aside>
        <div className="lg:col-span-9">{children}</div>
      </div>
    </div>
  );
}
