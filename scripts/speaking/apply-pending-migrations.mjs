/**
 * Applies the migrations that `prisma migrate deploy` hangs on for this
 * database (the pooler connection at :6432 never releases Prisma's advisory
 * lock). It records each applied migration in `_prisma_migrations` with the
 * same SHA-256 checksum Prisma uses, so `prisma migrate status` stays truthful.
 *
 * Usage: node scripts/speaking/apply-pending-migrations.mjs
 */
import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const schema = process.env.DB_SCHEMA || "lango";
const url = new URL(process.env.DATABASE_URL);
url.searchParams.delete("schema");

const client = new pg.Client({ connectionString: url.toString() });
await client.connect();
await client.query(`SET search_path TO "${schema}"`);

const applied = new Set(
  (
    await client.query(
      `select migration_name from "${schema}"._prisma_migrations where finished_at is not null`,
    )
  ).rows.map((row) => row.migration_name),
);

const root = path.join(process.cwd(), "prisma", "migrations");
const names = (await readdir(root, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

let appliedCount = 0;

for (const name of names) {
  if (applied.has(name)) continue;

  const sql = await readFile(path.join(root, name, "migration.sql"), "utf8");
  const checksum = createHash("sha256").update(sql).digest("hex");
  const id = randomUUID();

  console.log(`→ applying ${name}`);

  await client.query("BEGIN");
  try {
    await client.query(sql);
    await client.query(
      `insert into "${schema}"._prisma_migrations
         (id, checksum, finished_at, migration_name, logs, rolled_back_at, started_at, applied_steps_count)
       values ($1, $2, now(), $3, null, null, now(), 1)`,
      [id, checksum, name],
    );
    await client.query("COMMIT");
    console.log(`  ✓ ${name}`);
    appliedCount += 1;
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(`  ✗ ${name}: ${error.message}`);
    await client.end();
    process.exit(1);
  }
}

console.log(
  appliedCount === 0
    ? "Nothing to apply — schema is up to date."
    : `Applied ${appliedCount} migration(s).`,
);

await client.end();
