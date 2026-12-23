import { Router } from 'express';
import geoip from 'geoip-lite';
import pool from '../db.js';
import { ADMIN_EMAIL } from '../middleware/auth.js';

const router = Router();

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

// Resolves a request's client IP to a country/city, never persisting the IP
// itself. Local/private IPs (dev, internal networks) have no geo data.
function locateRequest(req) {
  const ip = req.ip?.replace(/^::ffff:/, '');
  const geo = ip && geoip.lookup(ip);
  if (!geo) return { country: null, city: null };
  let country = geo.country || null;
  try { if (country) country = regionNames.of(country); } catch { /* keep code if name lookup fails */ }
  return { country, city: geo.city || null };
}

// POST /api/users/me — upsert user record on login
router.post('/me', async (req, res) => {
  const { uid, email, name: display_name, isAnonymous } = req.user;
  const { country, city } = locateRequest(req);
  try {
    await pool.query(`
      INSERT INTO users (uid, email, display_name, is_anonymous, country, city)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (uid) DO UPDATE SET
        email        = EXCLUDED.email,
        display_name = EXCLUDED.display_name,
        is_anonymous = EXCLUDED.is_anonymous,
        country       = COALESCE(EXCLUDED.country, users.country),
        city          = COALESCE(EXCLUDED.city, users.city)
    `, [uid, email, display_name, isAnonymous, country, city]);

    await pool.query(`
      INSERT INTO logs (uid, action, table_name, detail)
      VALUES ($1, 'upsert_user', 'users', $2)
    `, [uid, JSON.stringify({ email })]);

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/users/all — admin only: all users with their progress
router.get('/all', async (req, res) => {
  if (req.user.email !== ADMIN_EMAIL) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  try {
    // Per-script numbers come back as JSON maps keyed by language. Phrase and
    // number ids carry their script in the id (ar_… / ar-…); writing ids don't
    // (they're row ids like alif_2), so those come back as a list and the
    // admin page sorts them by script.
    const result = await pool.query(`
      SELECT
        u.uid, u.email, u.display_name, u.is_anonymous, u.created_at,
        u.country, u.city,
        COALESCE(us.streak_count, 0)      AS streak_count,
        COALESCE(us.streak_last_date, '') AS streak_last_date,
        COALESCE(us.highest_unlocked_level, 1)       AS highest_unlocked_level,
        COALESCE(us.highest_unlocked_levels, '{}')   AS highest_unlocked_levels,
        COALESCE((
          SELECT jsonb_object_agg(language, jsonb_build_object(
            'mastered', mastered, 'seen', seen, 'reviews', reviews, 'correct', correct, 'wrong', wrong))
          FROM (
            SELECT language,
              COUNT(*) FILTER (WHERE (correct - wrong) >= 5) AS mastered,
              COUNT(*) FILTER (WHERE seen > 0 OR correct + wrong > 0) AS seen,
              COALESCE(SUM(correct + wrong), 0) AS reviews,
              COALESCE(SUM(correct), 0) AS correct,
              COALESCE(SUM(wrong), 0)   AS wrong
            FROM char_progress WHERE uid = u.uid GROUP BY language
          ) c
        ), '{}') AS chars,
        (SELECT COUNT(*) FROM phrase_progress WHERE uid = u.uid AND seen >= 1 AND phrase_id LIKE 'ar\\_%')     AS phrases_arabic,
        (SELECT COUNT(*) FROM phrase_progress WHERE uid = u.uid AND seen >= 1 AND phrase_id NOT LIKE 'ar\\_%') AS phrases_amharic,
        (SELECT COUNT(*) FROM number_progress WHERE uid = u.uid AND seen >= 1 AND value LIKE 'ar-%')        AS numbers_arabic,
        (SELECT COUNT(*) FROM number_progress WHERE uid = u.uid AND seen >= 1 AND value NOT LIKE 'ar-%')    AS numbers_amharic,
        COALESCE((SELECT array_agg(char_id) FROM writing_progress WHERE uid = u.uid AND attempts > 0), '{}') AS writing_ids,
        (SELECT COUNT(*) FROM reading_progress WHERE uid = u.uid AND read) AS reading_read,
        COALESCE((
          SELECT jsonb_object_agg(language || '|' || feature, n)
          FROM (SELECT language, feature, SUM(count) AS n FROM activity WHERE uid = u.uid GROUP BY language, feature) a
        ), '{}') AS activity,
        COALESCE((
          SELECT jsonb_object_agg(language, to_char(last_day, 'YYYY-MM-DD'))
          FROM (SELECT language, MAX(day) AS last_day FROM activity WHERE uid = u.uid GROUP BY language) a
        ), '{}') AS last_active,
        (
          SELECT created_at FROM logs
          WHERE uid = u.uid
          ORDER BY created_at DESC
          LIMIT 1
        ) AS last_seen
      FROM users u
      LEFT JOIN user_settings us ON us.uid = u.uid
      ORDER BY u.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
