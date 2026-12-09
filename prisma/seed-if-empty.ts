import "dotenv/config";
import { ensureDbReady } from "../src/lib/db/prisma";
import { seedDatabase } from "./seed";

async function main() {
  if (
    process.env.DB_DRIVER?.toLowerCase() === "pglite" ||
    !process.env.DATABASE_URL
  ) {
    console.log("Skipping remote PostgreSQL seed-if-empty.");
    return;
  }

  const db = await ensureDbReady();
  const productCount = await db.product.count();

  if (productCount > 0) {
    console.log(
      `PostgreSQL already has ${productCount} products — skipping initial seed.`
    );
    return;
  }

  console.log("Empty PostgreSQL database detected — running initial seed...");
  await seedDatabase(db);
  console.log("Initial Vercel PostgreSQL seed completed successfully.");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("seed-if-empty failed:", err);
    process.exit(1);
  });
