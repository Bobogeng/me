import { Pool } from "pg";

const globalForPg = globalThis as typeof globalThis & {
  __bobogengPgPool?: Pool;
};

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getDbPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (!globalForPg.__bobogengPgPool) {
    globalForPg.__bobogengPgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 8,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      application_name: "bobogeng-me",
    });
  }

  return globalForPg.__bobogengPgPool;
}
