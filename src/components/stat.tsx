import type { ReactNode } from 'react'

export function Stat(props: {
  label: string
  value: ReactNode
  detail?: ReactNode
}) {
  return (
    <div className="bg-card flex min-w-0 grow basis-40 flex-col gap-1.5 px-4 py-3.5 sm:px-5 sm:py-4">
      <div className="text-muted-foreground text-xs">{props.label}</div>
      <div className="text-xl font-semibold tracking-tight break-words tabular-nums sm:text-2xl">
        {props.value}
      </div>
      {props.detail !== undefined && (
        <div className="text-muted-foreground text-xs">{props.detail}</div>
      )}
    </div>
  )
}

export function StatGrid(props: { children: ReactNode }) {
  return (
    <div className="bg-border flex flex-wrap gap-px overflow-hidden rounded-xl border">
      {props.children}
    </div>
  )
}
