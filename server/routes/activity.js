import { Router } from 'express';
import pool from '../db.js';
import { ADMIN_EMAIL } from '../middleware/auth.js';

const router = Router();

// Loose shape checks only: these are labels the client picks, never used as SQL
// identifiers, but keep junk (or huge strings) out of the table.
const FEATURE_RE  = /^[a-z]+(:[a-z0-9-]+)?$/;
const LANGUAGE_RE = /^[a-z]{2,20}$/;

// POST /api/activity — { language, feature }: count one use of a feature today
router.post('/', async (req, res) => {
  const { language, feature } = req.body || {};
  if (typeof feature !== 'string' || feature.length > 40 || !FEATURE_RE.test(feature)
      || typeof language !== 'string' || !LANGUAGE_RE.test(language)) {
    return res.status(400).json({ error: 'Bad activity' });
  }
  try {
    await pool.query(`
      INSERT INTO activity (uid, language, feature, day, count)
      VALUES ($1, $2, $3, CURRENT_DATE, 1)
      ON CONFLICT (uid, language, feature, day) DO UPDATE SET count = activity.count + 1
    `, [req.user.uid, language, feature]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/activity/summary — admin only. The admin's own use is left out so
// testing doesn't skew the numbers.
router.get('/summary', async (req, res) => {
  if (req.user.email !== ADMIN_EMAIL) return res.status(403).json({ error: 'Forbidden' });
  const notAdmin = `a.uid NOT IN (SELECT uid FROM users WHERE email = $1)`;
  try {
    const [features, daily, active] = await Promise.all([
      pool.query(`
        SELECT a.language, a.feature,
          COUNT(DISTINCT a.uid) FILTER (WHERE a.day > CURRENT_DATE - 7)  AS users_7d,
          COUNT(DISTINCT a.uid) FILTER (WHERE a.day > CURRENT_DATE - 30) AS users_30d,
          COUNT(DISTINCT a.uid)                                         AS users_all,
          COALESCE(SUM(a.count) FILTER (WHERE a.day > CURRENT_DATE - 30), 0) AS opens_30d,
          SUM(a.count)                                                  AS opens_all
        FROM activity a WHERE ${notAdmin}
        GROUP BY a.language, a.feature
      `, [ADMIN_EMAIL]),
      pool.query(`
        SELECT a.language, to_char(a.day, 'YYYY-MM-DD') AS day, COUNT(DISTINCT a.uid) AS users
        FROM activity a WHERE ${notAdmin} AND a.day > CURRENT_DATE - 30
        GROUP BY a.language, a.day
      `, [ADMIN_EMAIL]),
      pool.query(`
        SELECT a.language,
          COUNT(DISTINCT a.uid) FILTER (WHERE a.day = CURRENT_DATE)     AS today,
          COUNT(DISTINCT a.uid) FILTER (WHERE a.day > CURRENT_DATE - 7)  AS week,
          COUNT(DISTINCT a.uid) FILTER (WHERE a.day > CURRENT_DATE - 30) AS month,
          COUNT(DISTINCT a.uid)                                         AS all_time
        FROM activity a WHERE ${notAdmin}
        GROUP BY a.language
      `, [ADMIN_EMAIL]),
    ]);
    res.json({ features: features.rows, daily: daily.rows, active: active.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
