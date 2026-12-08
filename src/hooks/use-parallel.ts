import { useEffect, useState } from 'react'
import { getJson } from '@/api/get-json'
import type { ParallelOverlap } from '@/api/types'
import type { ParallelDimension } from '@/constants/dimensions'
import type { Filter, Range } from '@/types/dashboard'

export function useParallel(
  range: Range,
  filters: Filter[],
  dimension: ParallelDimension | null,
  version: string,
  idleTimeoutMinutes: number
) {
  const [loaded, setLoaded] = useState<{
    key: string
    overlaps: ParallelOverlap[]
  } | null>(null)
  const [failure, setFailure] = useState<{
    key: string
    message: string
  } | null>(null)
  const query =
    dimension === null
      ? null
      : `from=${range.from}&to=${range.to}&dimension=${dimension}&filters=${encodeURIComponent(JSON.stringify(filters))}&v=${version}&idle=${idleTimeoutMinutes}`

  useEffect(() => {
    if (query === null) {
      return
    }
    const controller = new AbortController()
    async function load(key: string) {
      try {
        const data = await getJson<{ overlaps: ParallelOverlap[] }>(
          `/api/parallel?${key}`,
          controller.signal
        )
        setLoaded({ key, overlaps: data.overlaps })
      } catch (error) {
        if (controller.signal.aborted) {
          return
        }
        setFailure({
          key,
          message: error instanceof Error ? error.message : String(error),
        })
      }
    }
    void load(query)
    return () => controller.abort()
  }, [query])

  return {
    overlaps: loaded === null ? null : loaded.overlaps,
    current: query !== null && loaded?.key === query,
    error: failure !== null && failure.key === query ? failure.message : null,
  }
}
