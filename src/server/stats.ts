import { idleTimeouts } from '../constants/idle-timeouts.ts'
import type { Statement } from './db.ts'
import {
  item,
  number,
  numberOrNull,
  text,
  textOrNull,
  unpack,
  type DayActivity,
  type DayDependency,
  type DayFile,
  type DaySession,
} from './rollups.ts'

export const cacheControl = 'private, max-age=31536000, immutable'

const datePattern = /^\d{4}-\d{2}-\d{2}$/

export function readDate(params: URLSearchParams, name: string) {
  const value = params.get(name)
  if (value === null || !datePattern.test(value) || Number.isNaN(Date.parse(value))) {
    return null
  }
  return value
}

export function readIdle(params: URLSearchParams) {
  const minutes = Number(params.get('idle'))
  const index = idleTimeouts.indexOf(minutes)
  return index === -1 ? null : { minutes, index }
}

export function daysStatement(
  column: 'activity' | 'files' | 'dependencies' | 'sessions',
  from: string,
  to: string
): Statement {
  return {
    sql: `SELECT date, ${column} FROM day_cache WHERE date BETWEEN ?1 AND ?2 ORDER BY date`,
    args: [from, to],
  }
}

export function activityRows(days: ArrayLike<unknown>[], idleIndex: number) {
  return days.flatMap((day) => {
    const date = text(day[0])
    const activity: DayActivity[] = unpack(day[1])
    return activity
      .map((row) => ({
        date,
        hour: row.hour,
        project: row.project,
        language: row.language,
        branch: row.branch,
        category: row.category,
        editor: row.editor,
        os: row.os,
        machine: row.machine,
        seconds: item(row.seconds, idleIndex),
        heartbeats: row.heartbeats,
        writes: row.writes,
        human_lines: row.human_lines,
        ai_lines: row.ai_lines,
        ai_input_tokens: row.ai_input_tokens,
        ai_output_tokens: row.ai_output_tokens,
        parallel_seconds: {
          project: item(row.parallel_seconds.project, idleIndex),
          branch: item(row.parallel_seconds.branch, idleIndex),
          language: item(row.parallel_seconds.language, idleIndex),
        },
      }))
      .toSorted((a, b) => a.hour - b.hour || b.seconds - a.seconds)
  })
}

export function sessionRows(days: ArrayLike<unknown>[], idleIndex: number) {
  return days.flatMap((day) => {
    const date = text(day[0])
    const sessions: DaySession[][] = unpack(day[1])
    return item(sessions, idleIndex).map((session) => ({
      date,
      start: session.start,
      end: session.end,
      seconds: session.seconds,
      heartbeats: session.heartbeats,
      main_project: session.projects[0] ?? null,
      projects: session.projects,
      languages: session.languages,
      file_switches: session.file_switches,
    }))
  })
}

export function fileRows(days: ArrayLike<unknown>[], idleIndex: number) {
  const totals = new Map<string, Omit<DayFile, 'seconds'> & { seconds: number }>()
  for (const day of days) {
    const files: DayFile[] = unpack(day[1])
    for (const file of files) {
      const id = JSON.stringify([file.project, file.entity, file.type, file.language])
      const total = totals.get(id) ?? {
        project: file.project,
        entity: file.entity,
        type: file.type,
        language: file.language,
        seconds: 0,
        heartbeats: 0,
        writes: 0,
        human_lines: 0,
        ai_lines: 0,
      }
      total.seconds += item(file.seconds, idleIndex)
      total.heartbeats += file.heartbeats
      total.writes += file.writes
      total.human_lines += file.human_lines
      total.ai_lines += file.ai_lines
      totals.set(id, total)
    }
  }
  return [...totals.values()].toSorted((a, b) => b.seconds - a.seconds)
}

export function dependencyRows(days: ArrayLike<unknown>[], idleIndex: number) {
  const totals = new Map<string, { project: string | null; dependency: string; seconds: number }>()
  for (const day of days) {
    const dependencies: DayDependency[] = unpack(day[1])
    for (const dependency of dependencies) {
      const id = JSON.stringify([dependency.project, dependency.dependency])
      const total = totals.get(id) ?? {
        project: dependency.project,
        dependency: dependency.dependency,
        seconds: 0,
      }
      total.seconds += item(dependency.seconds, idleIndex)
      totals.set(id, total)
    }
  }
  return [...totals.values()].toSorted((a, b) => b.seconds - a.seconds)
}

export function dayStatement(date: string): Statement {
  return {
    sql: `SELECT time, entity, type, category, project, branch, language, editor, machine, is_write, lineno,
        human_line_changes, ai_line_changes, id
      FROM heartbeats WHERE local_date = ?1`,
    args: [date],
  }
}

export function dayHeartbeats(rows: ArrayLike<unknown>[], nextTime: number | null, idleMinutes: number) {
  const heartbeats = rows
    .map((row) => ({
      time: number(row[0]),
      entity: text(row[1]),
      type: textOrNull(row[2]),
      category: textOrNull(row[3]),
      project: textOrNull(row[4]),
      branch: textOrNull(row[5]),
      language: textOrNull(row[6]),
      editor: textOrNull(row[7]),
      machine: textOrNull(row[8]),
      is_write: row[9] === null ? null : number(row[9]) !== 0,
      lineno: numberOrNull(row[10]),
      human_line_changes: numberOrNull(row[11]),
      ai_line_changes: numberOrNull(row[12]),
      id: number(row[13]),
    }))
    .toSorted((a, b) => a.time - b.time || a.id - b.id)
  return heartbeats.map((heartbeat, index) => {
    const next = heartbeats[index + 1]?.time ?? nextTime
    const gap = next === null ? Infinity : next - heartbeat.time
    return {
      time: heartbeat.time,
      duration: gap <= idleMinutes * 60 ? gap : 0,
      entity: heartbeat.entity,
      type: heartbeat.type,
      category: heartbeat.category,
      project: heartbeat.project,
      branch: heartbeat.branch,
      language: heartbeat.language,
      editor: heartbeat.editor,
      machine: heartbeat.machine,
      is_write: heartbeat.is_write,
      lineno: heartbeat.lineno,
      human_line_changes: heartbeat.human_line_changes,
      ai_line_changes: heartbeat.ai_line_changes,
    }
  })
}
