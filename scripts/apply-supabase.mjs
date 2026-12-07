import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import nextEnv from "@next/env";

const { Client } = pg;
const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const connectionString = process.env.DIRECT_URL;
if (!connectionString) {
  console.error("DIRECT_URL não configurada no .env.local");
  process.exit(1);
}

const migrationDir = path.join(process.cwd(), "supabase", "migrations");
const files = fs
  .readdirSync(migrationDir)
  .filter((file) => file.endsWith(".sql"))
  .sort();

const parsed = new URL(connectionString);
const client = new Client({
  host: parsed.hostname,
  port: Number(parsed.port || 5432),
  user: decodeURIComponent(parsed.username),
  password: decodeURIComponent(parsed.password),
  database: parsed.pathname.slice(1) || "postgres",
  ssl: { rejectUnauthorized: false },
});

try {
  await client.connect();
  await client.query("begin");
  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationDir, file), "utf8");
    await client.query(sql);
    console.log(`aplicado: ${file}`);
  }
  await client.query("commit");

  const tables = await client.query(`
    select tablename, rowsecurity
    from pg_tables
    where schemaname = 'public'
      and tablename in (
        'users','admin_sessions','categories','products','product_images',
        'product_variants','customers','orders','order_items','settings',
        'home_sections','home_section_products'
      )
    order by tablename
  `);
  const counts = {};
  for (const table of [
    "categories",
    "settings",
    "home_sections",
    "products",
    "orders",
    "customers",
    "users",
  ]) {
    const result = await client.query(`select count(*)::int as count from ${table}`);
    counts[table] = result.rows[0].count;
  }
  console.log(JSON.stringify({ tables: tables.rows, counts }, null, 2));
} catch (error) {
  try {
    await client.query("rollback");
  } catch {}
  console.error(error);
  process.exitCode = 1;
} finally {
  await client.end();
}
