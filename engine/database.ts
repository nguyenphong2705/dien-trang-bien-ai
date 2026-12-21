import { Pool } from "pg";
const globalDb = globalThis as typeof globalThis & { gamePool?: Pool };
export function database() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  if (!globalDb.gamePool) globalDb.gamePool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  return globalDb.gamePool;
}
