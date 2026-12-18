import { Router } from 'express';
import pool from '../db.js';

const router = Router();

const DEFAULT_LANGUAGE = 'amharic';

// Every non-default script gets its own `${language}Chars`/
// `${language}HighestUnlockedLevel` field on the client's progress object
// (see getLangCharsField/getLangHighestField in src/utils/progress.js) — these
// two helpers translate between that naming convention and the DB's
// `language` column so a new script needs no changes on either side.
function charsFieldName(language) {
  return language === DEFAULT_LANGUAGE ? 'chars' : `${language}Chars`;
}
function levelFieldName(language) {
  return language === DEFAULT_LANGUAGE ? 'highestUnlockedLevel' : `${language}HighestUnlockedLevel`;
}
// Collects { language: charsObject } from every `chars`/`${lang}Chars` field
// present in the request body.
function collectLangChars(body) {
  const out = { [DEFAULT_LANGUAGE]: body.chars || {} };
  for (const key of Object.keys(body)) {
    const m = key.match(/^([a-z]+)Chars$/);
    if (m && m[1] !== DEFAULT_LANGUAGE) out[m[1]] = body[key] || {};
  }
  return out;
}
// Collects { language: level } from every `${lang}HighestUnlockedLevel` field
// (the default language's level is handled separately via its own column).
function collectLangLevels(body) {
  const out = {};
  for (const key of Object.keys(body)) {
    const m = key.match(/^([a-z]+)HighestUnlockedLevel$/);
    if (m && m[1] !== DEFAULT_LANGUAGE) out[m[1]] = body[key];
  }
  return out;
}

// GET /api/progress — load char progress (every language) + streak + settings
router.get('/', async (req, res) => {
  const { uid } = req.user;
  try {
    const [charsResult, settingsResult] = await Promise.all([
      pool.query('SELECT * FROM char_progress WHERE uid = $1', [uid]),
      pool.query('SELECT * FROM user_settings WHERE uid = $1', [uid]),
    ]);

    // Bucket rows by language, then place each bucket under the client's
    // expected field name (chars / arabicChars / ...).
    const charsByLanguage = {};
    for (const row of charsResult.rows) {
      const language = row.language || DEFAULT_LANGUAGE;
      const bucket = (charsByLanguage[language] ??= {});
      bucket[row.char_id] = {
        seen:     row.seen,
        correct:  row.correct,
        wrong:    row.wrong,
        mastered: row.mastered,
        lastSeen: row.last_seen,
        streak:   row.streak,
        interval: row.interval,
        due:      Number(row.due),
      };
    }

    // No data yet — tell the frontend to fall back to localStorage
    if (charsResult.rows.length === 0 && !settingsResult.rows[0]) {
      return res.json(null);
    }

    const s = settingsResult.rows[0] || {};
    const result = {
      streak:   { lastDate: s.streak_last_date || null, count: s.streak_count || 0 },
      settings: { audioEnabled: s.audio_enabled ?? true, englishFallback: s.english_fallback ?? true },
      phraseTestPassed:           s.phrase_test_passed ?? false,
      phraseTestHighScores:       s.phrase_test_high_scores || {},
      phraseTypingHighScores:     s.phrase_typing_high_scores || {},
      phraseFlashcardHighScores:  s.phrase_flashcard_high_scores || {},
      [charsFieldName(DEFAULT_LANGUAGE)]: charsByLanguage[DEFAULT_LANGUAGE] || {},
      [levelFieldName(DEFAULT_LANGUAGE)]: s.highest_unlocked_level || 1,
    };
    for (const language of Object.keys(charsByLanguage)) {
      if (language === DEFAULT_LANGUAGE) continue;
      result[charsFieldName(language)] = charsByLanguage[language];
    }
    for (const [language, level] of Object.entries(s.highest_unlocked_levels || {})) {
      result[levelFieldName(language)] = level;
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/progress — save full progress blob (upserts each char row, any language)
router.put('/', async (req, res) => {
  const { uid } = req.user;
  const {
    streak = {}, settings = {}, highestUnlockedLevel, phraseTestPassed,
    phraseTestHighScores, phraseTypingHighScores, phraseFlashcardHighScores,
  } = req.body;
  const langChars  = collectLangChars(req.body);
  const langLevels = collectLangLevels(req.body);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let charCount = 0;
    for (const [language, chars] of Object.entries(langChars)) {
      for (const [char_id, s] of Object.entries(chars)) {
        charCount++;
        await client.query(`
          INSERT INTO char_progress
            (uid, language, char_id, seen, correct, wrong, mastered, last_seen, streak, interval, due)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          ON CONFLICT (uid, language, char_id) DO UPDATE SET
            seen      = EXCLUDED.seen,
            correct   = EXCLUDED.correct,
            wrong     = EXCLUDED.wrong,
            mastered  = EXCLUDED.mastered,
            last_seen = EXCLUDED.last_seen,
            streak    = EXCLUDED.streak,
            interval  = EXCLUDED.interval,
            due       = EXCLUDED.due
        `, [uid, language, char_id, s.seen, s.correct, s.wrong, s.mastered, s.lastSeen, s.streak, s.interval, s.due]);
      }
    }

    // Merge (never blindly overwrite) non-default-language levels into the
    // stored map: a save for one language shouldn't erase another's, and a
    // stale/out-of-order request shouldn't regress one that's already
    // higher — same monotonic guarantee GREATEST gives the default
    // language's dedicated column below, just done in JS since a per-key
    // GREATEST over a JSONB map has no clean single-expression SQL form.
    const existingLevels = (await client.query(
      'SELECT highest_unlocked_levels FROM user_settings WHERE uid = $1', [uid]
    )).rows[0]?.highest_unlocked_levels || {};
    const mergedLevels = { ...existingLevels };
    for (const [language, level] of Object.entries(langLevels)) {
      mergedLevels[language] = Math.max(mergedLevels[language] || 1, level || 1);
    }

    await client.query(`
      INSERT INTO user_settings
        (uid, audio_enabled, english_fallback, streak_last_date, streak_count, highest_unlocked_level, phrase_test_passed, phrase_test_high_scores, phrase_typing_high_scores, phrase_flashcard_high_scores, highest_unlocked_levels)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      ON CONFLICT (uid) DO UPDATE SET
        audio_enabled                 = EXCLUDED.audio_enabled,
        english_fallback              = EXCLUDED.english_fallback,
        streak_last_date              = EXCLUDED.streak_last_date,
        streak_count                  = EXCLUDED.streak_count,
        highest_unlocked_level        = GREATEST(user_settings.highest_unlocked_level, EXCLUDED.highest_unlocked_level),
        phrase_test_passed            = user_settings.phrase_test_passed OR EXCLUDED.phrase_test_passed,
        phrase_test_high_scores       = EXCLUDED.phrase_test_high_scores,
        phrase_typing_high_scores     = EXCLUDED.phrase_typing_high_scores,
        phrase_flashcard_high_scores  = EXCLUDED.phrase_flashcard_high_scores,
        highest_unlocked_levels       = EXCLUDED.highest_unlocked_levels
    `, [uid, settings.audioEnabled ?? true, settings.englishFallback ?? true,
        streak.lastDate ?? null, streak.count ?? 0,
        highestUnlockedLevel ?? 1, phraseTestPassed ?? false,
        JSON.stringify(phraseTestHighScores ?? {}),
        JSON.stringify(phraseTypingHighScores ?? {}),
        JSON.stringify(phraseFlashcardHighScores ?? {}),
        JSON.stringify(mergedLevels)]);

    await client.query(`
      INSERT INTO logs (uid, action, table_name, detail)
      VALUES ($1, 'save_progress', 'char_progress', $2)
    `, [uid, JSON.stringify({ char_count: charCount })]);

    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// DELETE /api/progress — wipe all progress for the user (every language)
router.delete('/', async (req, res) => {
  const { uid } = req.user;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM char_progress    WHERE uid = $1', [uid]);
    await client.query('DELETE FROM phrase_progress   WHERE uid = $1', [uid]);
    await client.query('DELETE FROM number_progress   WHERE uid = $1', [uid]);
    await client.query('DELETE FROM writing_progress  WHERE uid = $1', [uid]);
    await client.query('DELETE FROM reading_progress  WHERE uid = $1', [uid]);
    await client.query('DELETE FROM user_settings     WHERE uid = $1', [uid]);
    await client.query(`
      INSERT INTO logs (uid, action, table_name, detail)
      VALUES ($1, 'reset_progress', 'all', '{}')
    `, [uid]);
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

export default router;
