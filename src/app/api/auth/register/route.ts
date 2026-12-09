import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { ensureDbReady } from "@/lib/db/prisma";
import { registerSchema } from "@/lib/validators/auth";
import {
  isSupabaseConfigured,
  setLocalSessionCookie,
} from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { notificationService } from "@/lib/services/notification.service";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`register:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again shortly." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid registration details." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const db = await ensureDbReady();

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }

  const customerRole = await db.role.findUnique({
    where: { code: "CUSTOMER" },
  });
  if (!customerRole) {
    return NextResponse.json(
      { error: "Customer role not initialized." },
      { status: 500 }
    );
  }

  let supabaseUserId: string | null = null;
  if (isSupabaseConfigured()) {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: (items) => {
            items.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          },
        },
      }
    );
    const { data, error } = await supabase.auth.signUp({
      email,
      password: parsed.data.password,
      options: { data: { full_name: parsed.data.fullName } },
    });
    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message ?? "Unable to register with authentication provider." },
        { status: 400 }
      );
    }
    supabaseUserId = data.user.id;
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const created = await db.user.create({
    data: {
      email,
      supabaseUserId,
      passwordHash,
      roleId: customerRole.id,
      profile: {
        create: {
          fullName: parsed.data.fullName,
          phone: parsed.data.phone,
          preferredPincode: parsed.data.preferredPincode || null,
        },
      },
      wishlist: { create: {} },
    },
    include: { role: true, profile: true },
  });

  if (!isSupabaseConfigured()) {
    await setLocalSessionCookie(created.id);
  }

  await notificationService.sendCustomerWelcome({
    userId: created.id,
    email: created.email,
    fullName: parsed.data.fullName,
  });

  return NextResponse.json(
    {
      user: {
        id: created.id,
        email: created.email,
        fullName: created.profile?.fullName ?? parsed.data.fullName,
        roleCode: created.role.code,
      },
    },
    { status: 201 }
  );
}
