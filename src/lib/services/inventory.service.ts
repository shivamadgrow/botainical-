import { InventoryMovementReason, Prisma } from "@prisma/client";

export class InsufficientStockError extends Error {
  variantId: string;
  constructor(message: string, variantId: string) {
    super(message);
    this.name = "InsufficientStockError";
    this.variantId = variantId;
  }
}

/**
 * Reserves stock inside a PostgreSQL transaction using row-level locking
 * (FOR UPDATE) to prevent concurrent buyers from overselling the last unit.
 */
export async function reserveInventoryTx(
  tx: Prisma.TransactionClient,
  args: {
    inventoryId: string;
    variantId: string;
    quantity: number;
    orderId: string;
    actorUserId?: string | null;
  }
): Promise<void> {
  const rows = await tx.$queryRaw<
    Array<{ id: string; availableQty: number; reservedQty: number; isActive: boolean }>
  >`
    SELECT id, "availableQty", "reservedQty", "isActive"
    FROM "Inventory"
    WHERE id = ${args.inventoryId}
    FOR UPDATE
  `;

  const row = rows[0];
  if (!row || !row.isActive) {
    throw new InsufficientStockError(
      "Selected inventory source is inactive or unavailable.",
      args.variantId
    );
  }

  const freeQty = row.availableQty - row.reservedQty;
  if (freeQty < args.quantity) {
    throw new InsufficientStockError(
      `Only ${Math.max(0, freeQty)} unit(s) available right now.`,
      args.variantId
    );
  }

  await tx.inventory.update({
    where: { id: args.inventoryId },
    data: { reservedQty: { increment: args.quantity } },
  });

  await tx.inventoryMovement.create({
    data: {
      inventoryId: args.inventoryId,
      deltaAvailable: 0,
      deltaReserved: args.quantity,
      reason: "RESERVATION",
      referenceId: args.orderId,
      actorUserId: args.actorUserId ?? null,
      note: `Reserved ${args.quantity} unit(s) for order checkout`,
    },
  });
}

/**
 * Releases reserved stock (on payment failure, expiration, or cancellation before capture).
 */
export async function releaseReservationTx(
  tx: Prisma.TransactionClient,
  args: {
    inventoryId: string;
    quantity: number;
    orderId: string;
    actorUserId?: string | null;
    reason?: InventoryMovementReason;
    note?: string;
  }
): Promise<void> {
  const rows = await tx.$queryRaw<
    Array<{ id: string; reservedQty: number }>
  >`
    SELECT id, "reservedQty"
    FROM "Inventory"
    WHERE id = ${args.inventoryId}
    FOR UPDATE
  `;
  const row = rows[0];
  if (!row) return;

  const decrementBy = Math.min(row.reservedQty, args.quantity);
  if (decrementBy <= 0) return;

  await tx.inventory.update({
    where: { id: args.inventoryId },
    data: { reservedQty: { decrement: decrementBy } },
  });

  await tx.inventoryMovement.create({
    data: {
      inventoryId: args.inventoryId,
      deltaAvailable: 0,
      deltaReserved: -decrementBy,
      reason: args.reason ?? "RELEASE",
      referenceId: args.orderId,
      actorUserId: args.actorUserId ?? null,
      note: args.note ?? `Released ${decrementBy} reserved unit(s)`,
    },
  });
}

/**
 * Commits reserved stock upon confirmed payment / COD acceptance,
 * permanently reducing both availableQty and reservedQty.
 */
export async function commitReservedInventoryTx(
  tx: Prisma.TransactionClient,
  args: {
    inventoryId: string;
    quantity: number;
    orderId: string;
    actorUserId?: string | null;
  }
): Promise<void> {
  const rows = await tx.$queryRaw<
    Array<{ id: string; availableQty: number; reservedQty: number }>
  >`
    SELECT id, "availableQty", "reservedQty"
    FROM "Inventory"
    WHERE id = ${args.inventoryId}
    FOR UPDATE
  `;
  const row = rows[0];
  if (!row) {
    throw new Error(`Inventory row ${args.inventoryId} missing during commit.`);
  }

  const commitReserved = Math.min(row.reservedQty, args.quantity);
  if (row.availableQty < args.quantity) {
    throw new Error(`Insufficient availableQty to commit order ${args.orderId}`);
  }

  await tx.inventory.update({
    where: { id: args.inventoryId },
    data: {
      availableQty: { decrement: args.quantity },
      reservedQty: { decrement: commitReserved },
    },
  });

  await tx.inventoryMovement.create({
    data: {
      inventoryId: args.inventoryId,
      deltaAvailable: -args.quantity,
      deltaReserved: -commitReserved,
      reason: "ORDER_CONFIRMED",
      referenceId: args.orderId,
      actorUserId: args.actorUserId ?? null,
      note: `Committed ${args.quantity} unit(s) for confirmed order`,
    },
  });
}

/**
 * Restores available stock when a confirmed/paid order is cancelled or refunded before dispatch.
 */
export async function restoreStockOnRefundTx(
  tx: Prisma.TransactionClient,
  args: {
    inventoryId: string;
    quantity: number;
    orderId: string;
    actorUserId?: string | null;
  }
): Promise<void> {
  await tx.inventory.update({
    where: { id: args.inventoryId },
    data: { availableQty: { increment: args.quantity } },
  });

  await tx.inventoryMovement.create({
    data: {
      inventoryId: args.inventoryId,
      deltaAvailable: args.quantity,
      deltaReserved: 0,
      reason: "REFUND_RESTORE",
      referenceId: args.orderId,
      actorUserId: args.actorUserId ?? null,
      note: `Restored ${args.quantity} unit(s) after cancellation/refund`,
    },
  });
}
