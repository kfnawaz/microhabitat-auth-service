import { db } from "../server/db/sqljs.js";

async function runMigrations() {
  console.log("Running migrations...");
  
  try {
    await db.initialize();
    console.log("Migrations completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  }
}

runMigrations();
