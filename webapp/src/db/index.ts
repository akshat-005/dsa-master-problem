import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) {
  // Fail loudly at runtime (not build time) if the DB isn't configured.
  console.warn("DATABASE_URL is not set — database features will not work.");
}

const sql = neon(url ?? "postgres://invalid");
export const db = drizzle(sql, { schema });
export { schema };
