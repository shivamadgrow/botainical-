import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { ensureDbReady } from "@/lib/db/prisma";
import { loginSchema } from "@/lib/validators/auth";
import {
  isSupabaseConfigured,
  setLocalSessionCookie,
} from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`login:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid credentials." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const db = await ensureDbReady();
  const user = await db.user.findFirst({
    where: { email, isActive: true, deletedAt: null },
    include: { role: true, profile: true, partner: true },
  });

  if (!user) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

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
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: parsed.data.password,
    });
    if (error || !data.user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }
    if (!user.supabaseUserId) {
      await db.user.update({
        where: { id: user.id },
        data: { supabaseUserId: data.user.id },
      });
    }
  } else {
    if (!user.passwordHash) {
      return NextResponse.json(
        { error: "Password sign-in is not configured for this account." },
        { status: 401 }
      );
    }
    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }
    await setLocalSessionCookie(user.id);
  }

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      fullName: user.profile?.fullName ?? user.email,
      roleCode: user.role.code,
      partnerStatus: user.partner?.status ?? null,
    },
  });
}
