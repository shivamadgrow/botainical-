import crypto from "node:crypto";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { PartnerStatus, RoleCode } from "@prisma/client";
import { ensureDbReady } from "@/lib/db/prisma";

export const SESSION_COOKIE_NAME = "vanaura_session";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  roleCode: RoleCode;
  permissions: string[];
  partnerId: string | null;
  partnerStatus: PartnerStatus | null;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
  );
}

function getSessionSecret(): string {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SESSION_SECRET must be set in production");
  }
  return secret || "dev-only-insecure-secret-change-in-env";
}

interface SessionPayload {
  uid: string;
  exp: number;
}

export function signSessionToken(userId: string, ttlSeconds = 60 * 60 * 24 * 7): string {
  const payload: SessionPayload = {
    uid: userId,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.uid || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function setLocalSessionCookie(userId: string): Promise<void> {
  const token = signSessionToken(userId);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookies(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

async function fetchSessionUserById(userId: string): Promise<SessionUser | null> {
  const db = await ensureDbReady();
  const user = await db.user.findFirst({
    where: { id: userId, isActive: true, deletedAt: null },
    include: {
      role: true,
      profile: true,
      partner: {
        select: { id: true, status: true, deletedAt: true },
      },
    },
  });

  if (!user) return null;
  const permissions = Array.isArray(user.role.permissions)
    ? (user.role.permissions as string[])
    : [];

  return {
    id: user.id,
    email: user.email,
    fullName: user.profile?.fullName ?? user.email.split("@")[0],
    phone: user.profile?.phone ?? null,
    roleCode: user.role.code,
    permissions,
    partnerId:
      user.partner && !user.partner.deletedAt ? user.partner.id : null,
    partnerStatus:
      user.partner && !user.partner.deletedAt ? user.partner.status : null,
  };
}

/**
 * Resolves the authenticated user strictly on the server via Supabase Auth
 * (when configured) or our HMAC-signed HTTP-only session cookie, always
 * re-checking active status and role in PostgreSQL.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();

    if (isSupabaseConfigured()) {
      const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: {
            getAll: () => cookieStore.getAll(),
            setAll: () => {},
          },
        }
      );
      const {
        data: { user: sbUser },
      } = await supabase.auth.getUser();
      if (sbUser?.email) {
        const db = await ensureDbReady();
        const dbUser = await db.user.findFirst({
          where: {
            OR: [
              { supabaseUserId: sbUser.id },
              { email: sbUser.email.toLowerCase() },
            ],
            isActive: true,
            deletedAt: null,
          },
          select: { id: true },
        });
        if (dbUser) {
          return fetchSessionUserById(dbUser.id);
        }
      }
    }

    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    const payload = verifySessionToken(token);
    if (!payload) return null;
    return fetchSessionUserById(payload.uid);
  } catch {
    return null;
  }
}
