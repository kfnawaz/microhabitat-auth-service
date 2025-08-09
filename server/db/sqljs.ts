import initSqlJs from "sql.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class SqlJsDatabase {
  private db: any;
  private SQL: any;
  private dbPath: string;

  constructor(dbPath: string = "./data/auth.db") {
    this.dbPath = dbPath;
    this.ensureDataDirectory();
  }

  private ensureDataDirectory() {
    const dataDir = path.dirname(this.dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }

  async initialize() {
    this.SQL = await initSqlJs();
    
    if (fs.existsSync(this.dbPath)) {
      const data = fs.readFileSync(this.dbPath);
      this.db = new this.SQL.Database(data);
    } else {
      this.db = new this.SQL.Database();
    }

    await this.runMigrations();
  }

  private async runMigrations() {
    const migrationsDir = path.join(__dirname, "../migrations");
    
    if (!fs.existsSync(migrationsDir)) {
      return;
    }

    const files = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith(".sql"))
      .sort();

    for (const file of files) {
      const migrationName = file.replace(".sql", "");
      
      // Check if migration already applied
      try {
        const result = this.db.exec(
          "SELECT name FROM _migrations WHERE name = ?",
          [migrationName]
        );
        
        if (result.length > 0 && result[0].values.length > 0) {
          continue; // Migration already applied
        }
      } catch (err) {
        // _migrations table doesn't exist yet, that's fine
      }

      // Run migration
      const migrationPath = path.join(migrationsDir, file);
      const migrationSql = fs.readFileSync(migrationPath, "utf-8");
      
      this.db.exec(migrationSql);
      
      // Record migration
      this.db.exec(
        "INSERT INTO _migrations (name) VALUES (?)",
        [migrationName]
      );

      console.log(`Applied migration: ${migrationName}`);
    }

    await this.persistToFile();
  }

  async persistToFile() {
    const data = this.db.export();
    const tmpPath = this.dbPath + ".tmp";
    
    fs.writeFileSync(tmpPath, Buffer.from(data));
    fs.renameSync(tmpPath, this.dbPath);
  }

  exec(sql: string, params: any[] = []) {
    const stmt = this.db.prepare(sql);
    const result = stmt.run(params);
    stmt.free();
    return result;
  }

  get(sql: string, params: any[] = []) {
    const stmt = this.db.prepare(sql);
    const result = stmt.getAsObject(params);
    stmt.free();
    return result;
  }

  all(sql: string, params: any[] = []) {
    const stmt = this.db.prepare(sql);
    const results = [];
    
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    
    stmt.free();
    return results;
  }

  async tx(callback: (db: SqlJsDatabase) => Promise<any>) {
    this.db.exec("BEGIN TRANSACTION");
    
    try {
      const result = await callback(this);
      this.db.exec("COMMIT");
      await this.persistToFile();
      return result;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  close() {
    if (this.db) {
      this.db.close();
    }
  }
}

export const db = new SqlJsDatabase();

// Graceful shutdown
process.on("SIGINT", async () => {
  await db.persistToFile();
  db.close();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await db.persistToFile();
  db.close();
  process.exit(0);
});
