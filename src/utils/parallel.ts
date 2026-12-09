import { format } from 'echarts/core'
import type { ActivityRow } from '@/api/types'
import type { ParallelDimension } from '@/constants/dimensions'
import { groupSum } from '@/utils/aggregate'
import { bucketOf, formatBucket, type Granularity } from '@/utils/buckets'
import { formatDuration } from '@/utils/format'
import { hoursAxis } from '@/utils/hours-axis'

export function timeBars(props: {
  slices: { name: string; color: string; rows: ActivityRow[] }[]
  buckets: string[]
  granularity: Granularity
  parallel: ParallelDimension | null
  extraSeries: { name: string; color: string; data: number[] }[]
}) {
  const parallel = props.parallel
  const real = props.slices.map((slice) => {
    const totals = groupSum(
      slice.rows,
      (row) => bucketOf(row, props.granularity),
      (row) => row.seconds
    )
    return props.buckets.map((bucket) => totals.get(bucket) ?? 0)
  })
  const own = props.slices.map((slice) => {
    if (parallel === null) {
      return props.buckets.map(() => 0)
    }
    const totals = groupSum(
      slice.rows,
      (row) => bucketOf(row, props.granularity),
      (row) => row.parallel_seconds[parallel]
    )
    return props.buckets.map((bucket) => totals.get(bucket) ?? 0)
  })
  const realTotals = props.buckets.map((_, index) =>
    real.reduce((total, values) => total + (values[index] ?? 0), 0)
  )
  const ownTotals = props.buckets.map((_, index) =>
    own.reduce((total, values) => total + (values[index] ?? 0), 0)
  )

  return {
    grid: { left: 8, right: 8, top: 36, bottom: 8, containLabel: true },
    legend: { top: 0, left: 0, type: 'scroll' },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      confine: true,
      formatter: (params: { dataIndex: number }[]) => {
        const index = params[0]?.dataIndex ?? -1
        const bucket = props.buckets[index]
        if (bucket === undefined) {
          return ''
        }
        const lines = props.slices
          .map((slice, sliceIndex) => ({
            slice,
            real: real[sliceIndex]?.[index] ?? 0,
            own: own[sliceIndex]?.[index] ?? 0,
          }))
          .filter((line) => line.real > 0 || line.own > 0)
          .map((line) =>
            tooltipRow(
              `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:${line.slice.color}"></span>${format.encodeHTML(line.slice.name)}`,
              formatDuration(line.real),
              parallel === null ? null : formatDuration(line.own),
              false
            )
          )
        const extras = props.extraSeries.map((series) =>
          tooltipRow(
            format.encodeHTML(series.name),
            formatDuration(series.data[index] ?? 0),
            null,
            false
          )
        )
        return `<div style="min-width:220px">
          ${tooltipRow(format.encodeHTML(formatBucket(bucket, props.granularity)), 'Real', parallel === null ? null : 'Parallel', true)}
          ${lines.join('')}
          <div style="margin-top:4px;padding-top:4px;border-top:1px solid rgba(127,127,127,.3)">
            ${tooltipRow('Total', formatDuration(realTotals[index] ?? 0), parallel === null ? null : formatDuration(ownTotals[index] ?? 0), true)}
            ${extras.join('')}
          </div>
        </div>`
      },
    },
    xAxis: {
      type: 'category',
      data: props.buckets.map((bucket) =>
        formatBucket(bucket, props.granularity)
      ),
    },
    yAxis: hoursAxis(
      Math.max(
        0,
        ...realTotals,
        ...ownTotals,
        ...props.extraSeries.flatMap((series) => series.data)
      )
    ),
    series: [
      ...props.slices.map((slice, index) => ({
        type: 'bar',
        stack: 'real',
        name: slice.name,
        color: slice.color,
        barMaxWidth: 20,
        barGap: '15%',
        data: real[index],
      })),
      ...(parallel === null
        ? []
        : props.slices.map((slice, index) => ({
            type: 'bar',
            stack: 'parallel',
            name: slice.name,
            color: slice.color,
            barMaxWidth: 20,
            barGap: '15%',
            itemStyle: {
              decal: {
                symbol: 'rect',
                symbolSize: 1,
                dashArrayX: [1, 0],
                dashArrayY: [2, 4],
                rotation: -Math.PI / 4,
                color: 'rgba(0, 0, 0, 0.4)',
              },
            },
            data: own[index],
          }))),
      ...props.extraSeries.map((series) => ({
        type: 'line',
        name: series.name,
        color: series.color,
        symbol: 'none',
        lineStyle: { type: 'dashed', width: 1.5 },
        data: series.data,
      })),
    ],
  }
}

function tooltipRow(
  label: string,
  real: string,
  own: string | null,
  bold: boolean
) {
  const weight = bold ? 'font-weight:600;' : ''
  const cells = [real, ...(own === null ? [] : [own])]
    .map(
      (value) =>
        `<span style="width:64px;text-align:right;font-variant-numeric:tabular-nums;${weight}">${value}</span>`
    )
    .join('')
  return `<div style="display:flex;gap:12px;align-items:center"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;${weight}">${label}</span>${cells}</div>`
}
