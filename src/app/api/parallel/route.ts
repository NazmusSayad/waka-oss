import { parallelDimensions } from '@/constants/dimensions.ts'
import { db } from '@/server/db.ts'
import { computeParallel, laneOf } from '@/server/parallel.ts'
import {
  cacheControl,
  daysStatement,
  filtersSchema,
  parallelRows,
  parallelStatement,
  readDate,
  readIdle,
} from '@/server/stats.ts'
import { textOrNull } from '@/server/rollups.ts'

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const from = readDate(params, 'from')
  const to = readDate(params, 'to')
  if (from === null || to === null) {
    return Response.json({ error: 'from and to must be YYYY-MM-DD dates' }, { status: 400 })
  }
  const idle = readIdle(params)
  if (idle === null) {
    return Response.json({ error: 'idle must be a supported idle timeout in minutes' }, { status: 400 })
  }
  const dimension = parallelDimensions.find((item) => item === params.get('dimension'))
  if (dimension === undefined) {
    return Response.json({ error: `dimension must be one of ${parallelDimensions.join(', ')}` }, { status: 400 })
  }
  let filters
  try {
    filters = filtersSchema.parse(JSON.parse(params.get('filters') ?? ''))
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 400 })
  }
  if (filters.length === 0) {
    const days = await db.execute(daysStatement('parallel', from, to))
    return Response.json(
      { overlaps: parallelRows(days.rows, idle.index, dimension) },
      { headers: { 'cache-control': cacheControl } }
    )
  }
  const result = await db.execute(parallelStatement(from, to, filters, idle.minutes, dimension))
  const spans = result.rows.map((row) => ({
    time: Number(row[0]),
    duration: Number(row[1]),
    lane: laneOf({ project: textOrNull(row[2]), branch: textOrNull(row[3]), language: textOrNull(row[4]) }, dimension),
  }))
  return Response.json({ overlaps: computeParallel(spans, from, to) }, { headers: { 'cache-control': cacheControl } })
}
