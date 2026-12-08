CREATE TABLE `day_cache` (
	`date` text PRIMARY KEY NOT NULL,
	`chain_end` real,
	`activity` blob NOT NULL,
	`files` blob NOT NULL,
	`dependencies` blob NOT NULL,
	`sessions` blob NOT NULL,
	`parallel` blob NOT NULL
);
--> statement-breakpoint
CREATE INDEX `day_cache_chain_end` ON `day_cache` (`chain_end`);--> statement-breakpoint
CREATE TABLE `heartbeats` (
	`id` integer PRIMARY KEY NOT NULL,
	`time` real NOT NULL,
	`entity` text NOT NULL,
	`type` text,
	`category` text,
	`project` text,
	`branch` text,
	`language` text,
	`dependencies` text,
	`lines` integer,
	`lineno` integer,
	`cursorpos` integer,
	`is_write` integer,
	`project_root_count` integer,
	`human_line_changes` integer,
	`ai_line_changes` integer,
	`ai_session` text,
	`ai_input_tokens` integer,
	`ai_output_tokens` integer,
	`ai_cached_input_tokens` integer,
	`ai_prompt_length` integer,
	`ai_subscription_plan` text,
	`user_agent` text,
	`editor` text,
	`os` text,
	`machine` text,
	`local_date` text NOT NULL,
	`local_hour` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `heartbeats_time` ON `heartbeats` (`time`);--> statement-breakpoint
CREATE INDEX `heartbeats_local_hour` ON `heartbeats` (`local_date`,`local_hour`);--> statement-breakpoint
CREATE UNIQUE INDEX `heartbeats_time_entity_unique` ON `heartbeats` (`time`,`entity`);--> statement-breakpoint
CREATE TABLE `settings` (
	`idle_timeout_minutes` integer NOT NULL,
	`built_id` integer DEFAULT 0 NOT NULL,
	`rebuilt_at` real
);
--> statement-breakpoint
INSERT INTO `settings` (`idle_timeout_minutes`) VALUES (15);
