import { readFile } from "node:fs/promises";
import { pool } from "./db.js";

const reset = process.argv.includes("--reset");

const readSql = (name) =>
  readFile(new URL(name, import.meta.url), "utf8");

try {
  if (reset) {
    await pool.query(await readSql("./reset.sql"));
    console.log("Existing tables dropped.");
  }

  await pool.query(await readSql("./database.sql"));
  console.log("Database tables and sample data are ready.");
} catch (error) {
  console.error("Database setup failed:", error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}