import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/lib/db/prisma";
import { AuthorizationError, requireAdmin } from "@/lib/auth/guards";
import { recordAuditLog } from "@/lib/services/audit.service";
import { slugify } from "@/lib/utils";

const categorySchema = z.object({
  name: z.string().trim().min(2),
  description: z.string().trim().min(5),
  imageUrl: z.string().trim().min(1).default("/images/plant-monstera.jpg"),
});

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid category." }, { status: 400 });
    }

    const db = await ensureDbReady();
    const cat = await db.category.create({
      data: {
        name: parsed.data.name,
        slug: slugify(parsed.data.name),
        description: parsed.data.description,
        imageUrl: parsed.data.imageUrl,
      },
    });
    await recordAuditLog({
      actorUserId: admin.id,
      actorRole: admin.roleCode,
      action: "ADMIN_CREATE_CATEGORY",
      entityType: "Category",
      entityId: cat.id,
      afterData: cat,
    });
    return NextResponse.json({ category: cat }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create category." }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json().catch(() => null);
    const parsed = z
      .object({ id: z.string().min(1), isActive: z.boolean() })
      .safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update." }, { status: 400 });
    }
    const db = await ensureDbReady();
    const cat = await db.category.update({
      where: { id: parsed.data.id },
      data: { isActive: parsed.data.isActive },
    });
    await recordAuditLog({
      actorUserId: admin.id,
      actorRole: admin.roleCode,
      action: "ADMIN_TOGGLE_CATEGORY",
      entityType: "Category",
      entityId: cat.id,
      afterData: { isActive: cat.isActive },
    });
    return NextResponse.json({ category: cat });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update category." }, { status: 400 });
  }
}
