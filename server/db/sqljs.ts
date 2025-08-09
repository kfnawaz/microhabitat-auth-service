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
      console.log("No migrations directory found");
      return;
    }

    const files = fs.readdirSync(migrationsDir)
      .filter(file => file.endsWith(".sql"))
      .sort();

    console.log("Found migration files:", files);

    for (const file of files) {
      const migrationName = file.replace(".sql", "");
      
      // Check if migration already applied
      try {
        const result = this.db.exec(
          "SELECT name FROM _migrations WHERE name = ?",
          [migrationName]
        );
        
        if (result.length > 0 && result[0].values.length > 0) {
          console.log(`Migration ${migrationName} already applied`);
          continue; // Migration already applied
        }
      } catch (err) {
        console.log(`_migrations table doesn't exist yet for ${migrationName}, proceeding...`);
      }

      // Run migration
      const migrationPath = path.join(migrationsDir, file);
      const migrationSql = fs.readFileSync(migrationPath, "utf-8");
      
      console.log(`Running migration ${migrationName}...`);
      this.db.exec(migrationSql);
      
      // Record migration
      try {
        this.db.run(
          "INSERT INTO _migrations (name) VALUES (?)",
          [migrationName]
        );
      } catch (err) {
        console.log("Error recording migration:", err);
      }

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
    try {
      this.db.run(sql, params);
      return { changes: this.db.getRowsModified() };
    } catch (error) {
      console.error("SQL exec error:", error, "SQL:", sql, "Params:", params);
      throw error;
    }
  }

  get(sql: string, params: any[] = []) {
    try {
      const results = this.db.exec(sql, params);
      if (results.length === 0 || results[0].values.length === 0) {
        return undefined;
      }
      
      const columns = results[0].columns;
      const values = results[0].values[0];
      const result = {};
      
      for (let i = 0; i < columns.length; i++) {
        result[columns[i]] = values[i];
      }
      
      return result;
    } catch (error) {
      console.error("SQL get error:", error, "SQL:", sql, "Params:", params);
      return undefined;
    }
  }

  all(sql: string, params: any[] = []) {
    try {
      const results = this.db.exec(sql, params);
      if (results.length === 0) {
        return [];
      }
      
      const columns = results[0].columns;
      const values = results[0].values;
      
      return values.map(row => {
        const result = {};
        for (let i = 0; i < columns.length; i++) {
          result[columns[i]] = row[i];
        }
        return result;
      });
    } catch (error) {
      console.error("SQL all error:", error, "SQL:", sql, "Params:", params);
      return [];
    }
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
