import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "dotenv/config";
import pg from "pg";

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sqlPath = process.argv[2];

if (!sqlPath) {
  console.error("Usage: node scripts/run-sql.js <path-to-sql>");
  process.exit(1);
}

const filePath = path.resolve(__dirname, "..", sqlPath);
const sql = await fs.readFile(filePath, "utf8");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

try {
  await pool.query(sql);
  console.log(`Executed ${sqlPath}`);
} finally {
  await pool.end();
}
