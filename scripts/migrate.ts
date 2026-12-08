import { runMigrations } from '../src/server/migrate.ts'
import { rebuildIfDirty } from '../src/server/rollups.ts'

await runMigrations()
console.log('migrations applied')
const started = performance.now()
await rebuildIfDirty(0)
console.log(`day cache up to date in ${((performance.now() - started) / 1000).toFixed(0)}s`)
