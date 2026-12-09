import { PGlite } from "@electric-sql/pglite";
import { PrismaClient } from "@prisma/client";
import { PrismaPGlite } from "pglite-prisma-adapter";
import { applyMigrationsToPglite } from "./prisma";

/**
 * Creates an isolated in-memory PostgreSQL instance (via PGlite) with full
 * Prisma migrations & constraints applied for deterministic Vitest suites.
 */
export async function createTestPrismaClient(): Promise<{
  prisma: PrismaClient;
  cleanup: () => Promise<void>;
}> {
  const pglite = new PGlite();
  await applyMigrationsToPglite(pglite);
  const adapter = new PrismaPGlite(pglite);
  const prisma = new PrismaClient({ adapter });

  return {
    prisma,
    cleanup: async () => {
      await prisma.$disconnect();
      await pglite.close();
    },
  };
}
