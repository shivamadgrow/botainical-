import { ensureDbReady } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/guards";
import { AdminSettingsClient } from "@/components/admin/admin-settings-client";
import { isSupabaseConfigured } from "@/lib/auth/session";
import { isRazorpayConfigured } from "@/lib/services/payment.service";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const admin = await requireAdmin();
  const db = await ensureDbReady();

  const [setting, users] = await Promise.all([
    db.systemSetting.findUnique({ where: { key: "marketplace_config" } }),
    db.user.findMany({
      where: { deletedAt: null },
      include: {
        role: true,
        profile: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const val = (setting?.value as {
    codEnabledGlobally?: boolean;
    partnerAllocationMode?: "AUTO_WITH_ADMIN_OVERRIDE" | "ADMIN_APPROVAL_REQUIRED";
    partnerResponseWindowMinutes?: number;
  } | null) ?? {};

  const integrations = [
    {
      name: "PostgreSQL Database",
      configured: process.env.DB_DRIVER === "pg",
      detail:
        process.env.DB_DRIVER === "pg"
          ? "Connected via pg driver adapter"
          : "Using local PGlite PostgreSQL (.pglite-data)",
    },
    {
      name: "Supabase Auth & Storage",
      configured: isSupabaseConfigured(),
      detail: isSupabaseConfigured()
        ? "Supabase project connected"
        : "Using local HMAC session & private disk fallback",
    },
    {
      name: "Razorpay Payments",
      configured: isRazorpayConfigured(),
      detail: isRazorpayConfigured()
        ? "Live/Test Razorpay keys configured"
        : "Using Dev Sandbox HMAC simulator",
    },
    {
      name: "Email (Resend / SMTP)",
      configured: Boolean(process.env.RESEND_API_KEY),
      detail: process.env.RESEND_API_KEY ? "Resend active" : "Mock log adapter",
    },
    {
      name: "WhatsApp Cloud API",
      configured: Boolean(process.env.WHATSAPP_ACCESS_TOKEN),
      detail: process.env.WHATSAPP_ACCESS_TOKEN
        ? "Meta Cloud API active"
        : "Mock log adapter",
    },
    {
      name: "Google Maps Geocoding",
      configured: Boolean(process.env.GOOGLE_MAPS_API_KEY),
      detail: process.env.GOOGLE_MAPS_API_KEY
        ? "Google Geocoding API active"
        : "Curated Delhi NCR coordinate lookup",
    },
  ];

  return (
    <AdminSettingsClient
      currentUserRole={admin.roleCode}
      config={{
        codEnabledGlobally: val.codEnabledGlobally ?? true,
        partnerAllocationMode:
          val.partnerAllocationMode ?? "AUTO_WITH_ADMIN_OVERRIDE",
        partnerResponseWindowMinutes: val.partnerResponseWindowMinutes ?? 120,
      }}
      users={users.map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.profile?.fullName ?? u.email,
        roleCode: u.role.code,
        isActive: u.isActive,
        orderCount: u._count.orders,
      }))}
      integrations={integrations}
    />
  );
}
