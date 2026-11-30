import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  suchoraPgClient?: postgres.Sql;
  suchoraDb?: Database;
};

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getDb(): Database | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;

  if (!globalForDb.suchoraDb) {
    const client = postgres(url, {
      max: 10,
      idle_timeout: 20,
      connect_timeout: 10,
      prepare: false,
    });
    globalForDb.suchoraPgClient = client;
    globalForDb.suchoraDb = drizzle(client, { schema });
  }

  return globalForDb.suchoraDb;
}

export function requireDb(): Database {
  const db = getDb();
  if (!db) {
    throw new DatabaseUnavailableError("DATABASE_URL is not configured.");
  }
  return db;
}

export class DatabaseUnavailableError extends Error {
  constructor(message = "Database connection is not configured.") {
    super(message);
    this.name = "DatabaseUnavailableError";
  }
}

export * from "./schema";
