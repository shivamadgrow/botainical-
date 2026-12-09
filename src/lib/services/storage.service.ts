import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface UploadFileInput {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  folder: string;
  visibility: "public" | "private";
}

export interface StoredFileResult {
  storagePath: string;
  publicUrl: string | null;
  sizeBytes: number;
  mimeType: string;
}

export function validateUploadMetadata(mimeType: string, sizeBytes: number) {
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error(
      "Unsupported file type. Allowed formats: JPEG, PNG, WebP, or PDF."
    );
  }
  if (sizeBytes <= 0 || sizeBytes > MAX_FILE_BYTES) {
    throw new Error("File size must be between 1 byte and 5 MB.");
  }
}

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

export async function storeUploadedFile(
  input: UploadFileInput
): Promise<StoredFileResult> {
  validateUploadMetadata(input.mimeType, input.buffer.byteLength);

  const ext = path.extname(input.fileName).toLowerCase() || ".bin";
  const safeBase = crypto.randomUUID();
  const storagePath = `${input.folder}/${safeBase}${ext}`;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const bucket =
      input.visibility === "private"
        ? process.env.SUPABASE_PRIVATE_BUCKET || "partner-documents-private"
        : process.env.SUPABASE_PUBLIC_BUCKET || "marketplace-public";

    const { error } = await supabase.storage
      .from(bucket)
      .upload(storagePath, input.buffer, {
        contentType: input.mimeType,
        upsert: false,
      });

    if (error) {
      throw new Error(`Storage upload failed: ${error.message}`);
    }

    const publicUrl =
      input.visibility === "public"
        ? supabase.storage.from(bucket).getPublicUrl(storagePath).data.publicUrl
        : null;

    return {
      storagePath,
      publicUrl,
      sizeBytes: input.buffer.byteLength,
      mimeType: input.mimeType,
    };
  }

  // Safe local disk fallback for development when Supabase Storage isn't configured
  const rootDir =
    input.visibility === "private"
      ? path.join(process.cwd(), "storage-private")
      : path.join(process.cwd(), "public", "uploads");
  const fullPath = path.join(rootDir, storagePath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, input.buffer);

  return {
    storagePath,
    publicUrl:
      input.visibility === "public" ? `/uploads/${storagePath}` : null,
    sizeBytes: input.buffer.byteLength,
    mimeType: input.mimeType,
  };
}

export async function getPrivateDocumentSignedUrl(
  storagePath: string,
  expiresInSeconds = 300
): Promise<string> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const bucket =
      process.env.SUPABASE_PRIVATE_BUCKET || "partner-documents-private";
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUrl(storagePath, expiresInSeconds);
    if (error || !data?.signedUrl) {
      throw new Error("Could not generate signed URL for private document.");
    }
    return data.signedUrl;
  }

  return `/api/admin/partner-documents/file?path=${encodeURIComponent(storagePath)}`;
}
