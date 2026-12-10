import { NotificationChannel, NotificationStatus } from "@prisma/client";
import { ensureDbReady } from "@/lib/db/prisma";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface WhatsAppMessage {
  toPhone: string;
  templateKey: string;
  variables: Record<string, string>;
  fallbackText: string;
}

export interface EmailAdapter {
  readonly providerName: string;
  send(msg: EmailMessage): Promise<{ ok: boolean; status: NotificationStatus; detail?: string }>;
}

export interface WhatsAppAdapter {
  readonly providerName: string;
  send(msg: WhatsAppMessage): Promise<{ ok: boolean; status: NotificationStatus; detail?: string }>;
}

class MockEmailAdapter implements EmailAdapter {
  readonly providerName = "mock-email";
  async send(msg: EmailMessage) {
    console.info(`[MOCK EMAIL] To: ${msg.to} | Subject: ${msg.subject}`);
    return {
      ok: true,
      status: "MOCK_LOGGED" as NotificationStatus,
      detail: "EMAIL_PROVIDER=mock (configure RESEND_API_KEY or SMTP_* for live delivery)",
    };
  }
}

class ResendEmailAdapter implements EmailAdapter {
  readonly providerName = "resend";
  async send(msg: EmailMessage) {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM || "noreply@vanaurancr.in";
    if (!apiKey) {
      return new MockEmailAdapter().send(msg);
    }
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: msg.to,
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
      }),
    });
    if (!res.ok) {
      return {
        ok: false,
        status: "FAILED" as NotificationStatus,
        detail: `Resend HTTP ${res.status}`,
      };
    }
    return { ok: true, status: "SENT" as NotificationStatus };
  }
}

class MockWhatsAppAdapter implements WhatsAppAdapter {
  readonly providerName = "mock-whatsapp";
  async send(msg: WhatsAppMessage) {
    console.info(`[MOCK WHATSAPP] To: ${msg.toPhone} | Template: ${msg.templateKey}`);
    return {
      ok: true,
      status: "MOCK_LOGGED" as NotificationStatus,
      detail: "WHATSAPP_PROVIDER=mock (configure WHATSAPP_PHONE_NUMBER_ID & WHATSAPP_ACCESS_TOKEN)",
    };
  }
}

class MetaWhatsAppAdapter implements WhatsAppAdapter {
  readonly providerName = "meta-cloud-api";
  async send(msg: WhatsAppMessage) {
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const version = process.env.WHATSAPP_API_VERSION || "v21.0";
    if (!phoneId || !token) {
      return new MockWhatsAppAdapter().send(msg);
    }
    const cleanPhone = msg.toPhone.replace(/[^0-9]/g, "");
    const res = await fetch(
      `https://graph.facebook.com/${version}/${phoneId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: cleanPhone.startsWith("91") ? cleanPhone : `91${cleanPhone}`,
          type: "text",
          text: { body: msg.fallbackText },
        }),
      }
    );
    if (!res.ok) {
      return {
        ok: false,
        status: "FAILED" as NotificationStatus,
        detail: `WhatsApp API HTTP ${res.status}`,
      };
    }
    return { ok: true, status: "SENT" as NotificationStatus };
  }
}

function getEmailAdapter(): EmailAdapter {
  const provider = process.env.EMAIL_PROVIDER?.toLowerCase();
  if (provider === "resend" && process.env.RESEND_API_KEY) {
    return new ResendEmailAdapter();
  }
  return new MockEmailAdapter();
}

function getWhatsAppAdapter(): WhatsAppAdapter {
  const provider = process.env.WHATSAPP_PROVIDER?.toLowerCase();
  if (
    provider === "meta" &&
    process.env.WHATSAPP_PHONE_NUMBER_ID &&
    process.env.WHATSAPP_ACCESS_TOKEN
  ) {
    return new MetaWhatsAppAdapter();
  }
  return new MockWhatsAppAdapter();
}

async function persistNotification(params: {
  userId?: string | null;
  recipientEmail?: string | null;
  recipientPhone?: string | null;
  channel: NotificationChannel;
  templateKey: string;
  subject?: string;
  body: string;
  status: NotificationStatus;
  metadata?: Record<string, unknown>;
}) {
  if (process.env.VITEST) {
    return;
  }
  try {
    const db = await ensureDbReady();
    await db.notification.create({
      data: {
        userId: params.userId ?? null,
        recipientEmail: params.recipientEmail ?? null,
        recipientPhone: params.recipientPhone ?? null,
        channel: params.channel,
        templateKey: params.templateKey,
        subject: params.subject ?? null,
        body: params.body,
        status: params.status,
        metadata: (params.metadata ?? {}) as object,
      },
    });
  } catch (err) {
    console.error("Failed to persist notification log:", err);
  }
}

async function dispatch(params: {
  userId?: string | null;
  email?: string | null;
  phone?: string | null;
  templateKey: string;
  subject: string;
  body: string;
  variables?: Record<string, string>;
  inApp?: boolean;
}) {
  if (params.email) {
    const res = await getEmailAdapter().send({
      to: params.email,
      subject: params.subject,
      text: params.body,
    });
    await persistNotification({
      userId: params.userId,
      recipientEmail: params.email,
      channel: "EMAIL",
      templateKey: params.templateKey,
      subject: params.subject,
      body: params.body,
      status: res.status,
      metadata: { detail: res.detail },
    });
  }

  if (params.phone) {
    const res = await getWhatsAppAdapter().send({
      toPhone: params.phone,
      templateKey: params.templateKey,
      variables: params.variables ?? {},
      fallbackText: params.body,
    });
    await persistNotification({
      userId: params.userId,
      recipientPhone: params.phone,
      channel: "WHATSAPP",
      templateKey: params.templateKey,
      body: params.body,
      status: res.status,
      metadata: { detail: res.detail },
    });
  }

  if (params.inApp && params.userId) {
    await persistNotification({
      userId: params.userId,
      channel: "IN_APP",
      templateKey: params.templateKey,
      subject: params.subject,
      body: params.body,
      status: "SENT",
    });
  }
}

export const notificationService = {
  sendCustomerWelcome(args: { userId: string; email: string; fullName: string }) {
    return dispatch({
      userId: args.userId,
      email: args.email,
      templateKey: "CUSTOMER_REGISTERED",
      subject: "Welcome to Botanic Home Delhi NCR",
      body: `Namaste ${args.fullName}, your Botanic Home account is ready. Enter your Delhi NCR pincode to check live nursery delivery availability.`,
      inApp: true,
    });
  },

  sendOrderPlaced(args: {
    userId: string;
    email: string;
    phone?: string | null;
    orderNumber: string;
    totalAmount: string;
  }) {
    return dispatch({
      userId: args.userId,
      email: args.email,
      phone: args.phone,
      templateKey: "ORDER_PLACED",
      subject: `Order ${args.orderNumber} received`,
      body: `We have received your order ${args.orderNumber} for ₹${args.totalAmount}.`,
      inApp: true,
    });
  },

  sendPaymentStatus(args: {
    userId: string;
    email: string;
    phone?: string | null;
    orderNumber: string;
    succeeded: boolean;
    amount: string;
  }) {
    return dispatch({
      userId: args.userId,
      email: args.email,
      phone: args.phone,
      templateKey: args.succeeded ? "PAYMENT_SUCCESS" : "PAYMENT_FAILED",
      subject: args.succeeded
        ? `Payment confirmed for ${args.orderNumber}`
        : `Payment unsuccessful for ${args.orderNumber}`,
      body: args.succeeded
        ? `Payment of ₹${args.amount} for order ${args.orderNumber} was verified.`
        : `Payment of ₹${args.amount} for order ${args.orderNumber} could not be completed. Reserved stock has been released.`,
      inApp: true,
    });
  },

  sendFulfilmentUpdate(args: {
    userId: string;
    email: string;
    phone?: string | null;
    orderNumber: string;
    fulfilmentCode: string;
    stage: "ACCEPTED" | "DISPATCHED" | "DELIVERED";
  }) {
    const map = {
      ACCEPTED: `Your fulfilment ${args.fulfilmentCode} (order ${args.orderNumber}) has been accepted and is being prepared.`,
      DISPATCHED: `Your fulfilment ${args.fulfilmentCode} (order ${args.orderNumber}) has been dispatched.`,
      DELIVERED: `Your fulfilment ${args.fulfilmentCode} (order ${args.orderNumber}) has been delivered.`,
    };
    return dispatch({
      userId: args.userId,
      email: args.email,
      phone: args.phone,
      templateKey: `ORDER_${args.stage}`,
      subject: `Order ${args.orderNumber} — ${args.stage.toLowerCase()}`,
      body: map[args.stage],
      inApp: true,
    });
  },

  sendCancellationRefund(args: {
    userId: string;
    email: string;
    phone?: string | null;
    orderNumber: string;
    reason: string;
    refundAmount?: string;
  }) {
    return dispatch({
      userId: args.userId,
      email: args.email,
      phone: args.phone,
      templateKey: "ORDER_CANCELLED_REFUND",
      subject: `Order ${args.orderNumber} cancelled`,
      body: `Order ${args.orderNumber} was cancelled (${args.reason}).${
        args.refundAmount ? ` Refund of ₹${args.refundAmount} has been initiated.` : ""
      }`,
      inApp: true,
    });
  },

  sendPartnerApplicationReceived(args: {
    userId: string;
    email: string;
    phone: string;
    businessName: string;
  }) {
    return dispatch({
      userId: args.userId,
      email: args.email,
      phone: args.phone,
      templateKey: "PARTNER_APPLICATION_RECEIVED",
      subject: "Partner Nursery Application Received — Botanic Home Delhi NCR",
      body: `Thank you for applying with ${args.businessName}. Our operations team will review your documents and serviceable pincodes shortly.`,
      inApp: true,
    });
  },

  sendPartnerApplicationDecision(args: {
    userId: string;
    email: string;
    phone: string;
    businessName: string;
    approved: boolean;
    reason?: string | null;
  }) {
    return dispatch({
      userId: args.userId,
      email: args.email,
      phone: args.phone,
      templateKey: args.approved ? "PARTNER_APPROVED" : "PARTNER_REJECTED",
      subject: args.approved
        ? `${args.businessName} approved on Botanic Home`
        : `Partner application update for ${args.businessName}`,
      body: args.approved
        ? `Congratulations! ${args.businessName} is now approved. You can sign in to /partner/dashboard to manage inventory and orders.`
        : `Your partner application for ${args.businessName} was not approved.${args.reason ? ` Reason: ${args.reason}` : ""}`,
      inApp: true,
    });
  },

  sendNewPartnerOrder(args: {
    partnerUserId: string;
    email: string;
    phone: string;
    fulfilmentCode: string;
    pincode: string;
  }) {
    return dispatch({
      userId: args.partnerUserId,
      email: args.email,
      phone: args.phone,
      templateKey: "NEW_PARTNER_ORDER",
      subject: `New Fulfilment Assigned: ${args.fulfilmentCode}`,
      body: `Fulfilment ${args.fulfilmentCode} for pincode ${args.pincode} requires your acceptance in the Partner Dashboard.`,
      inApp: true,
    });
  },

  sendSettlementProcessed(args: {
    partnerUserId: string;
    email: string;
    phone: string;
    settlementRef: string;
    netPayable: string;
    utrNumber: string;
  }) {
    return dispatch({
      userId: args.partnerUserId,
      email: args.email,
      phone: args.phone,
      templateKey: "SETTLEMENT_PROCESSED",
      subject: `Settlement ${args.settlementRef} Paid`,
      body: `Settlement ${args.settlementRef} of ₹${args.netPayable} has been processed (UTR: ${args.utrNumber}).`,
      inApp: true,
    });
  },
};
