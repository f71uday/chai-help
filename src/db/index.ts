import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type DatabaseInstance = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as typeof globalThis & {
  __chaiJarDb?: DatabaseInstance;
  __chaiJarPgClient?: ReturnType<typeof postgres>;
};

/**
 * Returns true when DATABASE_URL is present and non-empty.
 */
export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

/**
 * Lazily creates and caches the Drizzle PostgreSQL client.
 * Tuned for Supabase PgBouncer transaction poolers (port 6543).
 */
export function getDb(): DatabaseInstance {
  if (globalForDb.__chaiJarDb) {
    return globalForDb.__chaiJarDb;
  }

  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Add it to your environment before querying the database."
    );
  }

  const client = postgres(connectionString, {
    prepare: false,
    max: 5,
    idle_timeout: 20,
    connect_timeout: 15,
    max_lifetime: 60 * 10,
  });
  const db = drizzle(client, { schema });

  globalForDb.__chaiJarPgClient = client;
  globalForDb.__chaiJarDb = db;

  return db;
}
