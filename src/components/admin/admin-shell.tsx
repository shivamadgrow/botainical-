"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Boxes,
  ClipboardList,
  Handshake,
  IndianRupee,
  LayoutDashboard,
  Leaf,
  LogOut,
  MapPin,
  Megaphone,
  Settings,
  Sprout,
} from "lucide-react";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview & Reports", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders, Payments & Refunds", icon: ClipboardList },
  { href: "/admin/products", label: "Products & Categories", icon: Sprout },
  { href: "/admin/inventory", label: "Own & Partner Inventory", icon: Boxes },
  { href: "/admin/partners", label: "Partner Applications", icon: Handshake },
  { href: "/admin/pincodes", label: "Zones & Pincodes", icon: MapPin },
  { href: "/admin/commissions", label: "Commissions & Settlements", icon: IndianRupee },
  { href: "/admin/promotions", label: "Coupons, CMS & Reviews", icon: Megaphone },
  { href: "/admin/settings", label: "Customers, Staff & Settings", icon: Settings },
];

export function AdminShell({
  adminName,
  roleCode,
  children,
}: {
  adminName: string;
  roleCode: string;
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
    <div className="min-h-screen bg-[#F4F0E6]/40">
      <header className="border-b border-[#E5E9E1] bg-[#173D2B] text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="flex items-center gap-2">
              <Leaf className="h-5 w-5 text-[#8BAF78]" />
              <span className="font-serif text-lg font-bold">
                Botanic Home Operations Admin
              </span>
            </Link>
            <span className="hidden rounded bg-white/15 px-2 py-0.5 text-[11px] font-medium sm:inline">
              {roleCode}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="hidden text-white/80 md:inline">{adminName}</span>
            <Link href="/" className="text-white/85 hover:text-white">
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
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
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
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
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
