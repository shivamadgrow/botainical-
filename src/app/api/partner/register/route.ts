import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { storeUploadedFile } from "@/lib/services/storage.service";
import { notificationService } from "@/lib/services/notification.service";
import { setLocalSessionCookie } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/security/rate-limit";

const partnerRegisterSchema = z.object({
  businessName: z.string().trim().min(2, "Business name is required.").max(140),
  ownerName: z.string().trim().min(2, "Owner name is required.").max(100),
  mobile: z
    .string()
    .trim()
    .regex(/^(\+91)?[6-9]\d{9}$/, "Valid 10-digit Indian mobile number required."),
  email: z.string().trim().email("Valid email address required."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  addressLine: z.string().trim().min(5, "Business address is required."),
  city: z.string().trim().min(2, "City is required."),
  state: z.string().trim().min(2, "State is required."),
  pincode: z.string().trim().regex(/^\d{6}$/, "Valid 6-digit pincode required."),
  businessType: z.string().trim().min(2, "Business type is required."),
  gstNumber: z.string().trim().max(20).optional(),
  panNumber: z.string().trim().max(15).optional(),
  bankAccountHolder: z.string().trim().min(2, "Bank account holder name required."),
  bankAccountNumber: z.string().trim().min(6, "Valid bank account number required.").max(24),
  bankIfsc: z
    .string()
    .trim()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Valid 11-character IFSC code required (e.g. HDFC0001204)."),
  dailyOrderCapacity: z.coerce.number().int().min(1).max(500).default(25),
  serviceablePincodes: z.array(z.string().regex(/^\d{6}$/)).min(1, "Select at least one Delhi NCR pincode."),
});

function encryptBankAccount(accountNumber: string): string {
  const secret =
    process.env.AUTH_SESSION_SECRET || "dev-only-insecure-secret-change-in-env";
  const key = crypto.createHash("sha256").update(secret).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(accountNumber, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  const rl = checkRateLimit(`partner-reg:${ip}`, 5, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a minute." },
      { status: 429 }
    );
  }

  const contentType = req.headers.get("content-type") ?? "";
  let rawFields: Record<string, unknown> = {};
  const docFiles: Array<{ docType: "NURSERY_PHOTO" | "ADDRESS_PROOF" | "PAN_CARD" | "GST_CERT"; file: File }> = [];

  if (contentType.includes("multipart/form-data")) {
    const fd = await req.formData();
    rawFields = {
      businessName: fd.get("businessName"),
      ownerName: fd.get("ownerName"),
      mobile: fd.get("mobile"),
      email: fd.get("email"),
      password: fd.get("password"),
      addressLine: fd.get("addressLine"),
      city: fd.get("city"),
      state: fd.get("state"),
      pincode: fd.get("pincode"),
      businessType: fd.get("businessType"),
      gstNumber: fd.get("gstNumber") || undefined,
      panNumber: fd.get("panNumber") || undefined,
      bankAccountHolder: fd.get("bankAccountHolder"),
      bankAccountNumber: fd.get("bankAccountNumber"),
      bankIfsc: String(fd.get("bankIfsc") ?? "").toUpperCase(),
      dailyOrderCapacity: fd.get("dailyOrderCapacity") || 25,
      serviceablePincodes: fd.getAll("serviceablePincodes").map(String),
    };

    const nurseryPhoto = fd.get("nurseryPhoto");
    if (nurseryPhoto instanceof File && nurseryPhoto.size > 0) {
      docFiles.push({ docType: "NURSERY_PHOTO", file: nurseryPhoto });
    }
    const verificationDoc = fd.get("verificationDoc");
    if (verificationDoc instanceof File && verificationDoc.size > 0) {
      docFiles.push({ docType: "ADDRESS_PROOF", file: verificationDoc });
    }
  } else {
    const json = await req.json().catch(() => null);
    if (!json) {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }
    rawFields = json;
  }

  const parsed = partnerRegisterSchema.safeParse(rawFields);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid partner application." },
      { status: 400 }
    );
  }

  const db = await ensureDbReady();
  const email = parsed.data.email.toLowerCase();

  const existingUser = await db.user.findUnique({ where: { email } });
  if (existingUser) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 }
    );
  }

  const partnerRole = await db.role.findUnique({ where: { code: "PARTNER" } });
  if (!partnerRole) {
    return NextResponse.json(
      { error: "Partner role not initialized." },
      { status: 500 }
    );
  }

  // Upload verification documents privately BEFORE DB write
  const uploadedDocs: Array<{
    docType: "NURSERY_PHOTO" | "ADDRESS_PROOF" | "PAN_CARD" | "GST_CERT";
    storagePath: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
  }> = [];

  for (const item of docFiles) {
    const buf = Buffer.from(await item.file.arrayBuffer());
    const stored = await storeUploadedFile({
      buffer: buf,
      fileName: item.file.name,
      mimeType: item.file.type || "application/octet-stream",
      folder: `partners/${Date.now()}`,
      visibility: "private",
    });
    uploadedDocs.push({
      docType: item.docType,
      storagePath: stored.storagePath,
      fileName: item.file.name,
      mimeType: stored.mimeType,
      sizeBytes: stored.sizeBytes,
    });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const last4 = parsed.data.bankAccountNumber.slice(-4);
  const encryptedBank = encryptBankAccount(parsed.data.bankAccountNumber);

  const pincodeRows = await db.pincode.findMany({
    where: { code: { in: parsed.data.serviceablePincodes }, isActive: true },
  });

  const created = await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        passwordHash,
        roleId: partnerRole.id,
        profile: {
          create: {
            fullName: parsed.data.ownerName,
            phone: parsed.data.mobile,
            preferredPincode: parsed.data.pincode,
          },
        },
      },
    });

    const partner = await tx.partner.create({
      data: {
        userId: user.id,
        businessName: parsed.data.businessName,
        ownerName: parsed.data.ownerName,
        mobile: parsed.data.mobile,
        email,
        addressLine: parsed.data.addressLine,
        city: parsed.data.city,
        state: parsed.data.state,
        pincode: parsed.data.pincode,
        businessType: parsed.data.businessType,
        gstNumber: parsed.data.gstNumber || null,
        panNumber: parsed.data.panNumber || null,
        bankAccountHolder: parsed.data.bankAccountHolder,
        bankAccountLast4: last4,
        bankAccountEncrypted: encryptedBank,
        bankIfsc: parsed.data.bankIfsc,
        dailyOrderCapacity: parsed.data.dailyOrderCapacity,
        status: "PENDING",
        documents: {
          create: uploadedDocs,
        },
        servicePincodes: {
          create: pincodeRows.map((p) => ({
            pincodeId: p.id,
            deliveryFee: "59.00",
            estimatedDays: 2,
            isActive: true,
          })),
        },
      },
    });

    return { user, partner };
  });

  await setLocalSessionCookie(created.user.id);

  await notificationService.sendPartnerApplicationReceived({
    userId: created.user.id,
    email: created.partner.email,
    phone: created.partner.mobile,
    businessName: created.partner.businessName,
  });

  return NextResponse.json(
    {
      partnerId: created.partner.id,
      status: created.partner.status,
      message: "Application submitted. Pending admin approval.",
    },
    { status: 201 }
  );
}
