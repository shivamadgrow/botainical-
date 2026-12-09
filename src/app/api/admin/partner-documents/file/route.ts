import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { AuthorizationError, requireAdmin } from "@/lib/auth/guards";

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const relPath = req.nextUrl.searchParams.get("path") ?? "";
    const normalized = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, "");
    const root = path.resolve(process.cwd(), "storage-private");
    const fullPath = path.resolve(root, normalized);

    if (!fullPath.startsWith(root)) {
      return NextResponse.json({ error: "Invalid file path." }, { status: 400 });
    }

    const fileBuffer = await fs.readFile(fullPath);
    const ext = path.extname(fullPath).toLowerCase();
    const contentType =
      ext === ".pdf"
        ? "application/pdf"
        : ext === ".png"
        ? "image/png"
        : "image/jpeg";

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Document not found." }, { status: 404 });
  }
}
