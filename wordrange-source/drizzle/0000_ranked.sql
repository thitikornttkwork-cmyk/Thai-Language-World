CREATE TABLE IF NOT EXISTS ranked_runs (
 id TEXT PRIMARY KEY NOT NULL,
 token_hash TEXT NOT NULL,
 player TEXT NOT NULL,
 player_key TEXT NOT NULL,
 day TEXT NOT NULL,
 started_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 round INTEGER NOT NULL DEFAULT 0,
 score INTEGER NOT NULL DEFAULT 0,
 streak INTEGER NOT NULL DEFAULT 0,
 shots INTEGER NOT NULL DEFAULT 0,
 correct INTEGER NOT NULL DEFAULT 0,
 finished INTEGER NOT NULL DEFAULT 0,
 duration_ms INTEGER NOT NULL DEFAULT 0,
 last_choice TEXT,
 last_correct INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS ranked_day_score ON ranked_runs(day, finished, score DESC, duration_ms ASC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS ranked_player_day ON ranked_runs(player_key, day, started_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS ranked_active ON ranked_runs(day, finished, updated_at);
