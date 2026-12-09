import { RoleCode } from "@prisma/client";
import { getSessionUser, type SessionUser } from "./session";

export class AuthorizationError extends Error {
  status: number;
  constructor(message: string, status = 403) {
    super(message);
    this.name = "AuthorizationError";
    this.status = status;
  }
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new AuthorizationError("Authentication required.", 401);
  }
  return user;
}

export function assertRole(user: SessionUser, allowedRoles: RoleCode[]): void {
  if (!allowedRoles.includes(user.roleCode)) {
    throw new AuthorizationError(
      "You do not have permission to perform this action.",
      403
    );
  }
}

export async function requireRole(allowedRoles: RoleCode[]): Promise<SessionUser> {
  const user = await requireUser();
  assertRole(user, allowedRoles);
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  return requireRole(["ADMIN", "SUPER_ADMIN"]);
}

export async function requireSuperAdmin(): Promise<SessionUser> {
  return requireRole(["SUPER_ADMIN"]);
}

/**
 * Enforces strict server-side partner isolation.
 * Always derives partnerId from the authenticated session, never client input.
 */
export function assertApprovedPartner(user: SessionUser): {
  user: SessionUser;
  partnerId: string;
} {
  assertRole(user, ["PARTNER"]);
  if (!user.partnerId) {
    throw new AuthorizationError("No partner nursery profile linked.", 403);
  }
  if (user.partnerStatus !== "APPROVED") {
    throw new AuthorizationError(
      `Partner account is currently ${user.partnerStatus ?? "PENDING"}. Admin approval is required.`,
      403
    );
  }
  return { user, partnerId: user.partnerId };
}

export async function requireApprovedPartner(): Promise<{
  user: SessionUser;
  partnerId: string;
}> {
  const user = await requireUser();
  return assertApprovedPartner(user);
}

export function assertPartnerResourceOwnership(
  sessionPartnerId: string,
  resourcePartnerId: string | null | undefined
): void {
  if (!resourcePartnerId || resourcePartnerId !== sessionPartnerId) {
    throw new AuthorizationError(
      "Access denied: cannot access another partner's data.",
      403
    );
  }
}

export function assertCustomerOwnership(
  sessionUser: SessionUser,
  resourceUserId: string
): void {
  if (
    sessionUser.roleCode !== "ADMIN" &&
    sessionUser.roleCode !== "SUPER_ADMIN" &&
    sessionUser.id !== resourceUserId
  ) {
    throw new AuthorizationError(
      "Access denied: cannot access another customer's records.",
      403
    );
  }
}
