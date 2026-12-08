import type { ParallelOverlap } from '@/api/types'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { formatDuration, formatPercent } from '@/utils/format'

export function ParallelSummary(props: {
  realSeconds: number
  overlaps: ParallelOverlap[] | null
  current: boolean
  error: string | null
  noun: string
}) {
  const overlaps = props.overlaps
  const parallelSeconds =
    overlaps === null
      ? 0
      : overlaps.reduce((total, item) => total + item.seconds, 0)
  const peak =
    overlaps === null
      ? 0
      : Math.max(0, ...overlaps.map((item) => item.lanes.length))

  return (
    <dl
      className={cn(
        'grid grid-cols-3 gap-x-4 gap-y-3 transition-opacity lg:grid-cols-1 lg:content-start lg:border-l lg:pl-4',
        !props.current && overlaps !== null && 'opacity-60'
      )}
    >
      <div className="min-w-0">
        <dt className="text-muted-foreground text-xs">Real time</dt>
        <dd className="text-base font-semibold tabular-nums lg:text-lg">
          {formatDuration(props.realSeconds)}
        </dd>
      </div>
      <div className="min-w-0">
        <dt className="text-muted-foreground text-xs">Parallel time</dt>
        {props.error !== null && (
          <dd className="text-destructive text-xs">Couldn’t load</dd>
        )}
        {props.error === null && overlaps === null && (
          <dd>
            <Skeleton className="mt-1 h-5 w-16" />
          </dd>
        )}
        {props.error === null && overlaps !== null && (
          <>
            <dd className="text-base font-semibold tabular-nums lg:text-lg">
              {formatDuration(parallelSeconds)}
            </dd>
            <dd className="text-muted-foreground text-[11px]">
              {formatPercent(parallelSeconds, props.realSeconds)} of real time
            </dd>
          </>
        )}
      </div>
      <div className="min-w-0">
        <dt className="text-muted-foreground text-xs">Most at once</dt>
        {props.error !== null && (
          <dd className="text-muted-foreground text-xs">—</dd>
        )}
        {props.error === null && overlaps === null && (
          <dd>
            <Skeleton className="mt-1 h-5 w-10" />
          </dd>
        )}
        {props.error === null && overlaps !== null && (
          <>
            <dd className="text-base font-semibold tabular-nums lg:text-lg">
              {peak === 0 ? '—' : peak}
            </dd>
            <dd className="text-muted-foreground text-[11px]">
              {props.noun} active together
            </dd>
          </>
        )}
      </div>
    </dl>
  )
}
