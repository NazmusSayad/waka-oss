import { useMemo, useState } from 'react'
import type { ActivityRow, Status } from '@/api/types'
import { BarList } from '@/components/bar-list'
import { Chart } from '@/components/chart'
import { EmptyState } from '@/components/empty-state'
import { Panel } from '@/components/panel'
import { ParallelSummary } from '@/components/parallel-summary'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  dimensionLabels,
  dimensions,
  parallelDimensions,
  parallelNouns,
  type Dimension,
} from '@/constants/dimensions'
import { nodeLabel, sankey } from '@/features/explore/utils/sankey'
import { useParallel } from '@/hooks/use-parallel'
import { cn } from '@/lib/utils'
import type { Filter, Range } from '@/types/dashboard'
import { groupSum, sortedEntries, sum } from '@/utils/aggregate'
import {
  bucketOf,
  bucketsFor,
  formatBucket,
  granularityFor,
} from '@/utils/buckets'
import { colorFor, cssColor } from '@/utils/colors'
import { formatDuration, formatPercent, label } from '@/utils/format'
import { hoursAxis } from '@/utils/hours-axis'
import {
  parallelBuckets,
  parallelSeriesName,
  timeTooltip,
} from '@/utils/parallel'

type Slice = { key: string | null; other: boolean; seconds: number }

function topSlices(entries: [string | null, number][], limit: number): Slice[] {
  const top = entries
    .slice(0, limit)
    .map((entry) => ({ key: entry[0], other: false, seconds: entry[1] }))
  const rest = entries.slice(limit)
  if (rest.length === 0) {
    return top
  }
  return [
    ...top,
    { key: null, other: true, seconds: sum(rest, (entry) => entry[1]) },
  ]
}

function sliceName(slice: Slice) {
  return slice.other ? 'Other' : label(slice.key)
}

function sliceColor(slice: Slice) {
  return slice.other ? cssColor('--chart-other') : colorFor(slice.key)
}

export function Explore(props: {
  status: Status
  filters: Filter[]
  rows: ActivityRow[]
  previousRows: ActivityRow[]
  range: Range
  compare: boolean
  onFilter: (dimension: Dimension, value: string | null) => void
}) {
  const [dimension, setDimension] = useState<Dimension>('project')
  const parallelDimension =
    parallelDimensions.find((item) => item === dimension) ?? null
  const parallel = useParallel(
    props.range,
    props.filters,
    parallelDimension,
    props.status.version,
    props.status.idle_timeout_minutes
  )

  const breakdown = useMemo(() => {
    const entries = sortedEntries(
      groupSum(
        props.rows,
        (row) => row[dimension],
        (row) => row.seconds
      )
    )
    const previous = groupSum(
      props.previousRows,
      (row) => row[dimension],
      (row) => row.seconds
    )
    const total = sum(entries, (entry) => entry[1])
    const slices = topSlices(entries, 8)
    const topKeys = slices
      .filter((slice) => !slice.other)
      .map((slice) => slice.key)
    const granularity = granularityFor(props.range)
    const buckets = bucketsFor(props.range, granularity)
    const donut = {
      tooltip: {
        trigger: 'item',
        formatter: (params: { name: string; value: number }) =>
          `${params.name}<br/><b>${formatDuration(params.value)}</b> · ${formatPercent(params.value, total)}`,
      },
      series: [
        {
          type: 'pie',
          radius: ['58%', '88%'],
          padAngle: 1,
          itemStyle: { borderRadius: 3 },
          label: { show: false },
          data: slices.map((slice) => ({
            name: sliceName(slice),
            value: slice.seconds,
            itemStyle: { color: sliceColor(slice) },
          })),
        },
      ],
    }
    const bucketTotals = groupSum(
      props.rows,
      (row) => bucketOf(row, granularity),
      (row) => row.seconds
    )
    const parallelTotals = parallelBuckets(parallel.overlaps ?? [], granularity)
    const area = {
      grid: { left: 8, right: 8, top: 36, bottom: 8, containLabel: true },
      legend: { top: 0, left: 0, type: 'scroll' },
      tooltip: {
        trigger: 'axis',
        confine: true,
        formatter: (
          params: Parameters<typeof timeTooltip>[0] & { dataIndex: number }[]
        ) => {
          const bucket = buckets[params[0]?.dataIndex ?? -1] ?? ''
          return timeTooltip(
            params,
            bucketTotals.get(bucket) ?? 0,
            parallelDimension === null ? undefined : parallelTotals.get(bucket)
          )
        },
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: buckets.map((bucket) => formatBucket(bucket, granularity)),
      },
      yAxis: hoursAxis(Math.max(0, ...bucketTotals.values())),
      series: [
        ...slices.map((slice) => {
          const totals = groupSum(
            props.rows.filter((row) =>
              slice.other
                ? !topKeys.includes(row[dimension])
                : row[dimension] === slice.key
            ),
            (row) => bucketOf(row, granularity),
            (row) => row.seconds
          )
          return {
            type: 'line',
            name: sliceName(slice),
            stack: 'total',
            color: sliceColor(slice),
            symbol: 'none',
            triggerLineEvent: true,
            lineStyle: { width: 1, color: cssColor('--card') },
            areaStyle: { opacity: 1 },
            data: buckets.map((bucket) => totals.get(bucket) ?? 0),
          }
        }),
        ...(parallelDimension === null || parallel.overlaps === null
          ? []
          : [
              {
                type: 'line',
                name: parallelSeriesName,
                color: cssColor('--foreground'),
                symbolSize: 5,
                showSymbol: buckets.length <= 31,
                lineStyle: { width: 1.5 },
                z: 10,
                data: buckets.map(
                  (bucket) => parallelTotals.get(bucket)?.seconds ?? 0
                ),
              },
            ]),
      ],
    }
    return {
      total,
      slices,
      granularity,
      items: entries.map((entry) => ({
        key: entry[0],
        seconds: entry[1],
        previous: props.compare ? (previous.get(entry[0]) ?? 0) : null,
      })),
      donut,
      area,
    }
  }, [
    props.rows,
    props.previousRows,
    props.range,
    props.compare,
    dimension,
    parallelDimension,
    parallel.overlaps,
  ])

  const flow = useMemo(() => {
    const graph = sankey(props.rows)
    return {
      nodes: graph.nodes,
      option: {
        tooltip: {
          trigger: 'item',
          formatter: (params: {
            dataType: string
            name: string
            value: number
            data: { source?: string; target?: string }
          }) =>
            params.dataType === 'edge'
              ? `${nodeLabel(params.data.source ?? '')} → ${nodeLabel(params.data.target ?? '')}<br/><b>${formatDuration(params.value)}</b>`
              : `${nodeLabel(params.name)}<br/><b>${formatDuration(params.value)}</b>`,
        },
        series: [
          {
            type: 'sankey',
            left: 8,
            right: 140,
            top: 8,
            bottom: 8,
            nodeGap: 10,
            nodeWidth: 12,
            emphasis: { focus: 'adjacency' },
            lineStyle: { color: 'gradient', opacity: 0.25, curveness: 0.5 },
            label: {
              color: cssColor('--foreground'),
              fontSize: 11,
              formatter: (params: { name: string }) => nodeLabel(params.name),
            },
            data: graph.nodes.map((node) => ({
              name: node.name,
              itemStyle: {
                color:
                  node.dimension === null
                    ? cssColor('--chart-other')
                    : colorFor(node.key),
                borderWidth: 0,
              },
            })),
            links: graph.links,
          },
        ],
      },
    }
  }, [props.rows])

  if (props.rows.length === 0) {
    return (
      <EmptyState title="No activity in this range">
        Try a longer range or remove some filters.
      </EmptyState>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Label
          htmlFor="explore-dimension"
          className="text-muted-foreground text-xs font-normal"
        >
          Break down by
        </Label>
        <Select
          value={dimension}
          onValueChange={(value) => {
            const next = dimensions.find((item) => item === value)
            if (next === undefined) {
              throw new Error(`Unknown dimension: ${value}`)
            }
            setDimension(next)
          }}
        >
          <SelectTrigger id="explore-dimension" size="sm" className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {dimensions.map((item) => (
              <SelectItem key={item} value={item}>
                {dimensionLabels[item]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Panel
        title={`Share by ${dimensionLabels[dimension].toLowerCase()}`}
        description={`${breakdown.items.length} distinct · click to filter`}
      >
        <div className="grid items-start gap-6 md:grid-cols-[260px_1fr]">
          <div className="relative">
            <Chart
              option={breakdown.donut}
              height={260}
              onClick={(event) => {
                const slice = breakdown.slices[event.dataIndex]
                if (slice !== undefined && !slice.other) {
                  props.onFilter(dimension, slice.key)
                }
              }}
            />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-semibold tabular-nums">
                {formatDuration(breakdown.total)}
              </span>
              <span className="text-muted-foreground text-[11px]">total</span>
            </div>
          </div>
          <div className="max-h-[300px] overflow-y-auto">
            <BarList
              items={breakdown.items}
              total={breakdown.total}
              limit={50}
              onSelect={(key) => props.onFilter(dimension, key)}
            />
          </div>
        </div>
      </Panel>

      <Panel
        title="Over time"
        description={
          parallelDimension === null
            ? `Per ${breakdown.granularity} · top 8 stacked`
            : `Per ${breakdown.granularity} · top 8 stacked · the line is parallel time, when 2 or more ${parallelNouns[parallelDimension]} were active at once`
        }
      >
        <div
          className={cn(
            'grid gap-4',
            parallelDimension !== null && 'lg:grid-cols-[minmax(0,1fr)_10rem]'
          )}
        >
          {parallelDimension !== null && (
            <ParallelSummary
              realSeconds={breakdown.total}
              overlaps={parallel.overlaps}
              current={parallel.current}
              error={parallel.error}
              noun={parallelNouns[parallelDimension]}
            />
          )}
          <div className="min-w-0 lg:order-first">
            <Chart
              option={breakdown.area}
              height={300}
              onClick={(event) => {
                const slice = breakdown.slices[event.seriesIndex ?? -1]
                if (slice !== undefined && !slice.other) {
                  props.onFilter(dimension, slice.key)
                }
              }}
            />
          </div>
        </div>
      </Panel>

      <Panel
        title="Project → language → category"
        description="Top 10 projects and languages · click a node to filter"
      >
        <Chart
          option={flow.option}
          height={Math.max(320, flow.nodes.length * 18)}
          onClick={(event) => {
            const node = flow.nodes[event.dataIndex]
            if (
              event.dataType === 'node' &&
              node !== undefined &&
              node.dimension !== null
            ) {
              props.onFilter(node.dimension, node.key)
            }
          }}
        />
      </Panel>
    </div>
  )
}
