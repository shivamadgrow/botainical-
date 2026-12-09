import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";
import { PrismaPGlite } from "pglite-prisma-adapter";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
  pglite?: PGlite;
  pgPool?: Pool;
  dbReadyPromise?: Promise<void>;
};

function getMigrationSqlFiles(): string[] {
  const migrationsDir = path.join(process.cwd(), "prisma", "migrations");
  if (!fs.existsSync(migrationsDir)) return [];
  const entries = fs
    .readdirSync(migrationsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  const sqls: string[] = [];
  for (const dir of entries) {
    const filePath = path.join(migrationsDir, dir, "migration.sql");
    if (fs.existsSync(filePath)) {
      sqls.push(fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, ""));
    }
  }
  return sqls;
}

export async function applyMigrationsToPglite(client: PGlite): Promise<void> {
  const check = await client.query<{ exists: string | null }>(
    `SELECT to_regclass('public."Role"') AS exists;`
  );
  if (check.rows[0]?.exists) {
    return;
  }
  const sqlFiles = getMigrationSqlFiles();
  for (const sql of sqlFiles) {
    await client.exec(sql);
  }
}

function shouldUsePglite(): boolean {
  const driver = process.env.DB_DRIVER?.toLowerCase();
  if (driver === "pg" || driver === "postgres" || driver === "postgresql") {
    return false;
  }
  if (driver === "pglite") {
    return true;
  }
  return process.env.NODE_ENV !== "production";
}

function getOrCreatePrismaClient(): PrismaClient {
  if (globalForPrisma.prisma) {
    return globalForPrisma.prisma;
  }

  if (!shouldUsePglite()) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL must be set when DB_DRIVER=pg");
    }
    const pool =
      globalForPrisma.pgPool ??
      new Pool({
        connectionString,
        max: process.env.VERCEL ? 5 : 10,
      });
    globalForPrisma.pgPool = pool;
    const adapter = new PrismaPg(pool);
    const client = new PrismaClient({ adapter });
    globalForPrisma.prisma = client;
    return client;
  }

  const dataDir =
    process.env.PGLITE_DATA_DIR?.trim() ||
    path.join(process.cwd(), ".pglite-data");
  const pglite = globalForPrisma.pglite ?? new PGlite(dataDir);
  globalForPrisma.pglite = pglite;
  const adapter = new PrismaPGlite(pglite);
  const client = new PrismaClient({ adapter });
  globalForPrisma.prisma = client;
  return client;
}

/**
 * Ensures database client is initialized (and embedded PGlite schema is migrated
 * when using PGlite) before any query runs.
 */
export async function ensureDbReady(): Promise<PrismaClient> {
  const client = getOrCreatePrismaClient();
  if (shouldUsePglite() && globalForPrisma.pglite) {
    if (!globalForPrisma.dbReadyPromise) {
      globalForPrisma.dbReadyPromise = applyMigrationsToPglite(
        globalForPrisma.pglite
      );
    }
    await globalForPrisma.dbReadyPromise;
  }
  return client;
}
