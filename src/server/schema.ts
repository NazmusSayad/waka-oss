import { blob, index, integer, real, sqliteTable, text, unique } from 'drizzle-orm/sqlite-core'

export const heartbeats = sqliteTable(
  'heartbeats',
  {
    id: integer('id').primaryKey(),
    time: real('time').notNull(),
    entity: text('entity').notNull(),
    type: text('type'),
    category: text('category'),
    project: text('project'),
    branch: text('branch'),
    language: text('language'),
    dependencies: text('dependencies'),
    lines: integer('lines'),
    lineno: integer('lineno'),
    cursorpos: integer('cursorpos'),
    is_write: integer('is_write'),
    project_root_count: integer('project_root_count'),
    human_line_changes: integer('human_line_changes'),
    ai_line_changes: integer('ai_line_changes'),
    ai_session: text('ai_session'),
    ai_input_tokens: integer('ai_input_tokens'),
    ai_output_tokens: integer('ai_output_tokens'),
    ai_cached_input_tokens: integer('ai_cached_input_tokens'),
    ai_prompt_length: integer('ai_prompt_length'),
    ai_subscription_plan: text('ai_subscription_plan'),
    user_agent: text('user_agent'),
    editor: text('editor'),
    os: text('os'),
    machine: text('machine'),
    local_date: text('local_date').notNull(),
    local_hour: integer('local_hour').notNull(),
  },
  (table) => [
    unique().on(table.time, table.entity),
    index('heartbeats_time').on(table.time),
    index('heartbeats_local_hour').on(table.local_date, table.local_hour),
  ]
)

export const dayCache = sqliteTable(
  'day_cache',
  {
    date: text('date').primaryKey(),
    chain_end: real('chain_end'),
    activity: blob('activity').notNull(),
    files: blob('files').notNull(),
    dependencies: blob('dependencies').notNull(),
    sessions: blob('sessions').notNull(),
    parallel: blob('parallel').notNull(),
  },
  (table) => [index('day_cache_chain_end').on(table.chain_end)]
)

export const settings = sqliteTable('settings', {
  idle_timeout_minutes: integer('idle_timeout_minutes').notNull(),
  built_id: integer('built_id').notNull().default(0),
  rebuilt_at: real('rebuilt_at'),
})
