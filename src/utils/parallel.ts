import { format } from 'echarts/core'
import type { ParallelOverlap } from '@/api/types'
import { bucketOf, type Granularity } from '@/utils/buckets'
import { formatDuration, label } from '@/utils/format'

export const parallelSeriesName = 'Parallel time'

type Combination = { lanes: (string | null)[][]; seconds: number }

export function parallelBuckets(
  overlaps: ParallelOverlap[],
  granularity: Granularity
) {
  const buckets = new Map<
    string,
    { seconds: number; combinations: Map<string, Combination> }
  >()
  for (const overlap of overlaps) {
    const bucket = bucketOf(overlap, granularity)
    const entry = buckets.get(bucket) ?? {
      seconds: 0,
      combinations: new Map<string, Combination>(),
    }
    entry.seconds += overlap.seconds
    const key = JSON.stringify(overlap.lanes)
    const combination = entry.combinations.get(key) ?? {
      lanes: overlap.lanes,
      seconds: 0,
    }
    combination.seconds += overlap.seconds
    entry.combinations.set(key, combination)
    buckets.set(bucket, entry)
  }
  return buckets
}

export function timeTooltip(
  params: {
    name: string
    marker: string
    seriesName: string
    value: number
  }[],
  realSeconds: number,
  parallel:
    | { seconds: number; combinations: Map<string, Combination> }
    | undefined
) {
  const lines = params
    .filter(
      (param) => param.seriesName !== parallelSeriesName && param.value > 0
    )
    .map((param) =>
      row(
        `${param.marker}${format.encodeHTML(param.seriesName)}`,
        formatDuration(param.value)
      )
    )
  const summary = [
    row('<b>Real time</b>', `<b>${formatDuration(realSeconds)}</b>`),
  ]
  if (parallel !== undefined && parallel.seconds > 0) {
    summary.push(
      row('<b>Parallel time</b>', `<b>${formatDuration(parallel.seconds)}</b>`)
    )
    const combinations = [...parallel.combinations.values()].toSorted(
      (a, b) => b.seconds - a.seconds
    )
    for (const combination of combinations.slice(0, 3)) {
      summary.push(
        row(
          `<span style="opacity:.7">${format.encodeHTML(combination.lanes.map(laneName).join(' + '))}</span>`,
          `<span style="opacity:.7">${formatDuration(combination.seconds)}</span>`
        )
      )
    }
    if (combinations.length > 3) {
      summary.push(
        `<div style="opacity:.7">+${combinations.length - 3} more combinations</div>`
      )
    }
  }
  return `<div style="max-width:min(320px,80vw);white-space:normal">
    <div style="margin-bottom:4px">${format.encodeHTML(params[0]?.name ?? '')}</div>
    ${lines.join('')}
    <div style="margin-top:6px;padding-top:6px;border-top:1px solid rgba(127,127,127,.3)">${summary.join('')}</div>
  </div>`
}

export function laneName(lane: (string | null)[]) {
  return lane.map(label).join(' / ')
}

function row(left: string, right: string) {
  return `<div style="display:flex;gap:16px;justify-content:space-between"><span>${left}</span><span style="font-variant-numeric:tabular-nums;white-space:nowrap">${right}</span></div>`
}
