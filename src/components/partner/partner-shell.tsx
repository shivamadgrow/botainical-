"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Boxes,
  Building2,
  ClipboardList,
  IndianRupee,
  LayoutDashboard,
  Leaf,
  LogOut,
  MapPin,
} from "lucide-react";

const PARTNER_NAV = [
  { href: "/partner/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/partner/orders", label: "Orders & Fulfilment", icon: ClipboardList },
  { href: "/partner/inventory", label: "Products & Stock", icon: Boxes },
  { href: "/partner/pincodes", label: "Serviceable Pincodes", icon: MapPin },
  { href: "/partner/settlements", label: "Settlements", icon: IndianRupee },
  { href: "/partner/profile", label: "Business Profile", icon: Building2 },
];

export function PartnerShell({
  businessName,
  children,
}: {
  businessName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#F4F0E6]/45">
      <header className="border-b border-[#E5E9E1] bg-[#173D2B] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/partner/dashboard" className="flex items-center gap-2">
              <Leaf className="h-5 w-5 text-[#8BAF78]" />
              <span className="font-serif text-lg font-bold">
                Botanic Home Partner Hub
              </span>
            </Link>
            <span className="hidden rounded bg-white/10 px-2.5 py-0.5 text-xs text-white/90 sm:inline">
              {businessName}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <Link href="/" className="text-white/80 hover:text-white">
              Storefront ↗
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded border border-white/20 px-2.5 py-1.5 hover:bg-white/10 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <aside className="lg:col-span-3">
          <nav className="space-y-1 rounded-lg border border-[#E5E9E1] bg-white p-3 text-sm">
            {PARTNER_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-md px-3 py-2.5 font-medium transition-colors ${
                    active
                      ? "bg-[#173D2B] text-white"
                      : "text-[#202820] hover:bg-[#EDF3E9]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="lg:col-span-9">{children}</main>
      </div>
    </div>
  );
}
