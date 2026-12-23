-- Amharic Fidel App — PostgreSQL Schema
-- Run: psql amharic_fidel -f db/schema.sql

CREATE TABLE IF NOT EXISTS users (
  uid          TEXT PRIMARY KEY,
  email        TEXT,
  display_name TEXT,
  is_anonymous BOOL DEFAULT FALSE,
  created_at   TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_anonymous BOOL DEFAULT FALSE;
-- Derived from IP at request time (via self-hosted geoip-lite), never the
-- raw IP itself, and refreshed on every login.
ALTER TABLE users ADD COLUMN IF NOT EXISTS country TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS city    TEXT;

CREATE TABLE IF NOT EXISTS char_progress (
  uid       TEXT REFERENCES users(uid) ON DELETE CASCADE,
  char_id   TEXT,
  seen      INT     DEFAULT 0,
  correct   INT     DEFAULT 0,
  wrong     INT     DEFAULT 0,
  mastered  BOOL    DEFAULT FALSE,
  last_seen TIMESTAMPTZ,
  streak    INT     DEFAULT 0,
  interval  INT     DEFAULT 0,
  due       BIGINT  DEFAULT 0,
  PRIMARY KEY (uid, char_id)
);

CREATE TABLE IF NOT EXISTS phrase_progress (
  uid            TEXT REFERENCES users(uid) ON DELETE CASCADE,
  phrase_id      TEXT,
  seen           INT  DEFAULT 0,
  easy           INT  DEFAULT 0,
  hard           INT  DEFAULT 0,
  didnt_know     INT  DEFAULT 0,
  last_practiced TIMESTAMPTZ,
  PRIMARY KEY (uid, phrase_id)
);

CREATE TABLE IF NOT EXISTS number_progress (
  uid     TEXT REFERENCES users(uid) ON DELETE CASCADE,
  value   TEXT,
  seen    INT DEFAULT 0,
  correct INT DEFAULT 0,
  wrong   INT DEFAULT 0,
  PRIMARY KEY (uid, value)
);

CREATE TABLE IF NOT EXISTS writing_progress (
  uid            TEXT REFERENCES users(uid) ON DELETE CASCADE,
  char_id        TEXT,
  attempts       INT DEFAULT 0,
  correct        INT DEFAULT 0,
  almost         INT DEFAULT 0,
  wrong          INT DEFAULT 0,
  last_practiced TIMESTAMPTZ,
  PRIMARY KEY (uid, char_id)
);
-- No `language` column here on purpose, unlike char_progress below: every
-- script's char ids are namespaced apart at the app-data level (Arabic rows
-- use ids like `alif`/`ba`, never colliding with Amharic's `ha`/`le`), and
-- writing_progress is already keyed by the bare char_id with no other
-- per-language logic anywhere in src/utils/writingProgress.js — so it
-- already works correctly for any script with zero backend changes.

-- item_id is a sentence or dialogue id from readingSentences.js. Both "seen
-- this before" and "bookmarked" live on the same row since they're both just
-- a user's relationship to one reading item.
CREATE TABLE IF NOT EXISTS reading_progress (
  uid        TEXT REFERENCES users(uid) ON DELETE CASCADE,
  item_id    TEXT,
  read       BOOL DEFAULT FALSE,
  bookmarked BOOL DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (uid, item_id)
);

CREATE TABLE IF NOT EXISTS user_settings (
  uid                    TEXT PRIMARY KEY REFERENCES users(uid) ON DELETE CASCADE,
  audio_enabled          BOOL DEFAULT TRUE,
  english_fallback       BOOL DEFAULT TRUE,
  streak_last_date       TEXT,
  streak_count           INT  DEFAULT 0,
  highest_unlocked_level INT  DEFAULT 1,
  phrase_test_passed     BOOL DEFAULT FALSE,
  phrase_test_high_scores       JSONB DEFAULT '{}'::jsonb,
  phrase_typing_high_scores     JSONB DEFAULT '{}'::jsonb,
  phrase_flashcard_high_scores  JSONB DEFAULT '{}'::jsonb
);
-- CREATE TABLE IF NOT EXISTS is a no-op against a table that already exists
-- under an older shape, so columns added since this table was first created
-- anywhere (including via ad-hoc ALTERs against just one environment) need
-- to be listed here explicitly, or other environments silently drift behind.
ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS highest_unlocked_level INT DEFAULT 1;
ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS phrase_test_passed BOOL DEFAULT FALSE;
ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS phrase_test_high_scores JSONB DEFAULT '{}'::jsonb;
ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS phrase_typing_high_scores JSONB DEFAULT '{}'::jsonb;
ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS phrase_flashcard_high_scores JSONB DEFAULT '{}'::jsonb;

-- ─── Multi-language progress (Arabic, and whatever comes after it) ───────────
-- `char_progress`'s `language` column is a genuine key dimension: the
-- *client's* data model actually splits by language (progress.chars vs.
-- progress.arabicChars, see getLangCharsField in src/utils/progress.js), so
-- the server needs a way to bucket rows back into the right field on GET.
-- `phrase_progress`/`number_progress`/`reading_progress` do NOT have that —
-- like `writing_progress` above, they're always read back as one flat
-- object regardless of active language, and their ids are already
-- namespaced apart at the app-data level, so a `language` column would add
-- a schema dimension nothing ever reads. An earlier pass here added the
-- column to all three "as cheap insurance" without checking that — real
-- mistake, not just unnecessary: their routes' `ON CONFLICT (uid, phrase_id)`
-- (etc.) still targeted the *old* 2-column PK, so saving a second update to
-- an existing row would have thrown a Postgres error the moment the PK
-- actually got widened to 3 columns. Reverted before that ever reached
-- Neon (this migration had only been run locally) — do NOT re-add a
-- `language` column to these three without also updating their routes'
-- ON CONFLICT targets to match.
--
-- `user_settings` is different: it's one global row per user holding both
-- genuinely per-script state (highest_unlocked_level) and genuinely global
-- state (audio_enabled, streak, phrase_test_passed — these aren't
-- per-script, so widening this table's PK to (uid, language) the same way
-- would duplicate every global field across each script's row for no
-- reason). Instead: the existing `highest_unlocked_level` column keeps
-- meaning "the default language's level" (unchanged, backward compatible),
-- and a new `highest_unlocked_levels` JSONB column holds every other
-- script's level as a `{[language]: level}` map — mirrors
-- `getLangHighestField` in `src/utils/progress.js` (bare field for the
-- default language, derived-by-name field for everyone else), so a third
-- script needs no schema change here either.
ALTER TABLE char_progress    ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'amharic';
ALTER TABLE user_settings    ADD COLUMN IF NOT EXISTS highest_unlocked_levels JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Idempotent PK-widening: only run if the constraint hasn't already been
-- widened by a previous run of this file (checked via column count on the
-- existing PK, since re-running `ADD PRIMARY KEY` on an already-widened
-- table would error).
DO $$
BEGIN
  IF (SELECT array_length(conkey, 1) FROM pg_constraint
      WHERE conname = 'char_progress_pkey' AND conrelid = 'char_progress'::regclass) = 2 THEN
    ALTER TABLE char_progress DROP CONSTRAINT char_progress_pkey;
    ALTER TABLE char_progress ADD PRIMARY KEY (uid, language, char_id);
  END IF;
END $$;

-- Reverts the language column + PK-widening on phrase_progress/
-- number_progress/reading_progress from an earlier local-only run of this
-- file (see the comment above) — a no-op on any environment that never had
-- them (i.e. Neon, since this never got deployed there).
DO $$
BEGIN
  IF (SELECT array_length(conkey, 1) FROM pg_constraint
      WHERE conname = 'phrase_progress_pkey' AND conrelid = 'phrase_progress'::regclass) = 3 THEN
    ALTER TABLE phrase_progress DROP CONSTRAINT phrase_progress_pkey;
    ALTER TABLE phrase_progress ADD PRIMARY KEY (uid, phrase_id);
    ALTER TABLE phrase_progress DROP COLUMN language;
  END IF;
END $$;

DO $$
BEGIN
  IF (SELECT array_length(conkey, 1) FROM pg_constraint
      WHERE conname = 'number_progress_pkey' AND conrelid = 'number_progress'::regclass) = 3 THEN
    ALTER TABLE number_progress DROP CONSTRAINT number_progress_pkey;
    ALTER TABLE number_progress ADD PRIMARY KEY (uid, value);
    ALTER TABLE number_progress DROP COLUMN language;
  END IF;
END $$;

DO $$
BEGIN
  IF (SELECT array_length(conkey, 1) FROM pg_constraint
      WHERE conname = 'reading_progress_pkey' AND conrelid = 'reading_progress'::regclass) = 3 THEN
    ALTER TABLE reading_progress DROP CONSTRAINT reading_progress_pkey;
    ALTER TABLE reading_progress ADD PRIMARY KEY (uid, item_id);
    ALTER TABLE reading_progress DROP COLUMN language;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS guest_sessions (
  anon_id       TEXT PRIMARY KEY,
  first_seen    TIMESTAMPTZ DEFAULT now(),
  last_seen     TIMESTAMPTZ DEFAULT now(),
  highest_level INT DEFAULT 1,
  chars_seen    INT DEFAULT 0
);

-- Live AI-generated Read-mode sentences the user chose to save (most are
-- ephemeral and never reach this table; only an explicit "Save" persists
-- one). Audio is never stored here; it's re-synthesized on demand when a
-- saved sentence is replayed (see server/routes/generatedSentences.js).
CREATE TABLE IF NOT EXISTS generated_sentences (
  uid        TEXT REFERENCES users(uid) ON DELETE CASCADE,
  id         TEXT NOT NULL,
  amharic    TEXT NOT NULL,
  meaning    TEXT NOT NULL,
  words      JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (uid, id)
);

CREATE TABLE IF NOT EXISTS feedback (
  id         SERIAL PRIMARY KEY,
  uid        TEXT REFERENCES users(uid),
  anon_id    TEXT,
  message    TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS logs (
  id         SERIAL PRIMARY KEY,
  uid        TEXT REFERENCES users(uid),
  action     TEXT,
  table_name TEXT,
  detail     JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Feature usage for the admin page (added 2026-12-22). One row per user,
-- script, feature and day; `count` is how many times it was opened that day.
-- feature is a page ('phrases', 'write', 'numbers', …) or a page:sub-mode
-- ('phrases:flashcard', 'write:quiz'). Only collected from this date on;
-- older usage can only be inferred from the progress tables.
CREATE TABLE IF NOT EXISTS activity (
  uid      TEXT REFERENCES users(uid) ON DELETE CASCADE,
  language TEXT NOT NULL,
  feature  TEXT NOT NULL,
  day      DATE NOT NULL DEFAULT CURRENT_DATE,
  count    INT  NOT NULL DEFAULT 1,
  PRIMARY KEY (uid, language, feature, day)
);
CREATE INDEX IF NOT EXISTS activity_day_idx ON activity (day);
