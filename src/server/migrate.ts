import { fileURLToPath } from 'node:url'
import { drizzle } from 'drizzle-orm/libsql/web'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { db } from './db.ts'

export const migrationsFolder = fileURLToPath(new URL('../../migrations', import.meta.url))

export async function runMigrations() {
  await migrate(drizzle({ client: db }), { migrationsFolder })
}
