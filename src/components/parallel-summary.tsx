import { formatDuration } from '@/utils/format'

export function ParallelSummary(props: {
  realSeconds: number
  parallelSeconds: number
}) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 lg:grid-cols-1 lg:content-start lg:border-l lg:pl-4">
      <div className="min-w-0">
        <dt className="text-muted-foreground text-xs">Real time</dt>
        <dd className="text-base font-semibold tabular-nums lg:text-lg">
          {formatDuration(props.realSeconds)}
        </dd>
        <dd className="text-muted-foreground text-[11px]">Solid bars</dd>
      </div>
      <div className="min-w-0">
        <dt className="text-muted-foreground text-xs">Parallel time</dt>
        <dd className="text-base font-semibold tabular-nums lg:text-lg">
          {formatDuration(props.parallelSeconds)}
        </dd>
        <dd className="text-muted-foreground text-[11px]">
          Striped bars ·{' '}
          {props.realSeconds === 0
            ? '—'
            : `${(props.parallelSeconds / props.realSeconds).toFixed(2)}×`}{' '}
          real time
        </dd>
      </div>
    </dl>
  )
}
