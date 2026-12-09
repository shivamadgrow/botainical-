import { describe, it, expect } from "vitest";
import {
  assertApprovedPartner,
  assertCustomerOwnership,
  assertPartnerResourceOwnership,
  assertRole,
  AuthorizationError,
} from "@/lib/auth/guards";
import { signSessionToken, verifySessionToken } from "@/lib/auth/session";
import type { SessionUser } from "@/lib/auth/session";

const customerUser: SessionUser = {
  id: "user-cust-1",
  email: "cust1@example.com",
  fullName: "Customer One",
  phone: "9811112233",
  roleCode: "CUSTOMER",
  permissions: [],
  partnerId: null,
  partnerStatus: null,
};

const partnerUserA: SessionUser = {
  id: "user-partner-a",
  email: "partnera@example.com",
  fullName: "Partner A",
  phone: "9811110001",
  roleCode: "PARTNER",
  permissions: [],
  partnerId: "partner-a",
  partnerStatus: "APPROVED",
};

const pendingPartner: SessionUser = {
  ...partnerUserA,
  id: "user-partner-pending",
  partnerId: "partner-pending",
  partnerStatus: "PENDING",
};

const adminUser: SessionUser = {
  id: "user-admin-1",
  email: "admin@example.com",
  fullName: "Admin",
  phone: null,
  roleCode: "ADMIN",
  permissions: [],
  partnerId: null,
  partnerStatus: null,
};

describe("Session tokens & RBAC isolation guards", () => {
  it("signs and verifies HMAC session tokens and rejects tampering", () => {
    const token = signSessionToken("user-123", 3600);
    const decoded = verifySessionToken(token);
    expect(decoded?.uid).toBe("user-123");

    const tampered = token.slice(0, -3) + "xxx";
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it("blocks customers from admin or partner routes", () => {
    expect(() => assertRole(customerUser, ["ADMIN", "SUPER_ADMIN"])).toThrow(
      AuthorizationError
    );
    expect(() => assertApprovedPartner(customerUser)).toThrow(
      AuthorizationError
    );
  });

  it("blocks unapproved/pending partners from partner dashboard actions", () => {
    expect(() => assertApprovedPartner(pendingPartner)).toThrow(
      /Admin approval is required/
    );
  });

  it("enforces strict partner resource isolation", () => {
    const { partnerId } = assertApprovedPartner(partnerUserA);
    expect(() =>
      assertPartnerResourceOwnership(partnerId, "partner-a")
    ).not.toThrow();
    expect(() =>
      assertPartnerResourceOwnership(partnerId, "partner-b")
    ).toThrow(/another partner/);
  });

  it("enforces customer ownership while allowing admin visibility", () => {
    expect(() =>
      assertCustomerOwnership(customerUser, "user-cust-1")
    ).not.toThrow();
    expect(() =>
      assertCustomerOwnership(customerUser, "user-cust-2")
    ).toThrow(/another customer/);
    expect(() =>
      assertCustomerOwnership(adminUser, "user-cust-2")
    ).not.toThrow();
  });
});
