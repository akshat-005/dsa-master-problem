import { drizzle } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import * as schema from "./schema";

type DB = ReturnType<typeof drizzle<typeof schema>>;

// Lazy-init so importing this module is side-effect free. Next's "Collecting
// page data" build phase imports every route module; if DATABASE_URL is not
// present during that phase (or was added after the build started), we don't
// want `neon()` to throw at module load and fail the whole build.
let cached: DB | null = null;
function getDb(): DB {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  cached = drizzle(neon(url), { schema });
  return cached;
}

// Proxy keeps the `db.select(...)` call sites unchanged — the real client is
// only constructed on first property access (i.e. first real query at runtime).
export const db = new Proxy({} as DB, {
  get(_target, prop) {
    const real = getDb() as unknown as Record<PropertyKey, unknown>;
    const value = real[prop];
    return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(real) : value;
  },
}) as DB;

export { schema };
