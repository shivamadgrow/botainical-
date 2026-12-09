import { Prisma } from "@prisma/client";
import { ensureDbReady } from "@/lib/db/prisma";

export interface AuditInput {
  actorUserId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  beforeData?: unknown;
  afterData?: unknown;
  ipAddress?: string | null;
}

export async function recordAuditLog(
  input: AuditInput,
  tx?: Prisma.TransactionClient
): Promise<void> {
  const client = tx ?? (await ensureDbReady());
  await client.auditLog.create({
    data: {
      actorUserId: input.actorUserId ?? null,
      actorRole: input.actorRole ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      beforeData:
        input.beforeData !== undefined
          ? (input.beforeData as Prisma.InputJsonValue)
          : undefined,
      afterData:
        input.afterData !== undefined
          ? (input.afterData as Prisma.InputJsonValue)
          : undefined,
      ipAddress: input.ipAddress ?? null,
    },
  });
}
