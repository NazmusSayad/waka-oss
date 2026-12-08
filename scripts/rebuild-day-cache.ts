import { db } from '../src/server/db.ts'
import { rebuildIfDirty } from '../src/server/rollups.ts'

await db.execute('UPDATE settings SET built_id = 0')
console.log('rebuilding the day cache for every day')
const started = performance.now()
await rebuildIfDirty(0)
console.log(`day cache rebuilt in ${((performance.now() - started) / 1000).toFixed(0)}s`)
