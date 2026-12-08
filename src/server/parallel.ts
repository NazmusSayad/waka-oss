import type { ParallelDimension } from '../constants/dimensions.ts'
import { localTime } from './time.ts'

type Lane = (string | null)[]

export function laneOf(
  heartbeat: { project: string | null; branch: string | null; language: string | null },
  dimension: ParallelDimension
): Lane {
  if (dimension === 'branch') {
    return [heartbeat.project, heartbeat.branch]
  }
  return [heartbeat[dimension]]
}

export function computeParallel(spans: { time: number; duration: number; lane: Lane }[], from: string, to: string) {
  const lanes = new Map<string, Lane>()
  const events: { time: number; delta: number; lane: string }[] = []
  for (const span of spans) {
    const lane = JSON.stringify(span.lane)
    lanes.set(lane, span.lane)
    events.push({ time: span.time, delta: 1, lane }, { time: span.time + span.duration, delta: -1, lane })
  }
  events.sort((a, b) => a.time - b.time || a.delta - b.delta)

  const overlaps = new Map<string, { date: string; hour: number; lanes: Lane[]; seconds: number }>()
  const active = new Map<string, number>()
  let previous = 0
  let slot = Number.NEGATIVE_INFINITY
  let local = { date: '', hour: 0 }
  for (const event of events) {
    if (active.size > 1 && event.time > previous) {
      const currentSlot = Math.floor(previous / 900)
      if (currentSlot !== slot) {
        slot = currentSlot
        local = localTime(slot * 900)
      }
      if (local.date >= from && local.date <= to) {
        const keys = [...active.keys()].toSorted()
        const id = JSON.stringify([local.date, local.hour, keys])
        const overlap = overlaps.get(id) ?? {
          date: local.date,
          hour: local.hour,
          lanes: keys.map((key) => {
            const lane = lanes.get(key)
            if (lane === undefined) {
              throw new Error(`unknown lane ${key}`)
            }
            return lane
          }),
          seconds: 0,
        }
        overlap.seconds += event.time - previous
        overlaps.set(id, overlap)
      }
    }
    const count = (active.get(event.lane) ?? 0) + event.delta
    if (count === 0) {
      active.delete(event.lane)
    } else {
      active.set(event.lane, count)
    }
    previous = event.time
  }
  return [...overlaps.values()]
}
