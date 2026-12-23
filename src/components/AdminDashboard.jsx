import { useState, useEffect, useMemo } from 'react';
import { Wrench, Users, MessageCircle, Flame, Star, Activity, BarChart3 } from 'lucide-react';
import { loadAllUsersWithProgress, loadAllFeedback, loadActivitySummary } from '../utils/firebase.js';
import { getScript, DEFAULT_LANGUAGE } from '../data/scripts.js';

// Admin page, split by script (Amharic | Arabic). Two kinds of numbers:
// - Progress (letters, phrases, numbers, writing, reading) comes from the
//   progress tables, so it covers everyone since the start.
// - Feature usage (which pages and tabs people open) comes from the activity
//   table, which only started collecting on 2026-12-22. The admin's own use
//   is left out of the usage totals.

const SCRIPTS = ['amharic', 'arabic'];

const PAGE_LABELS = {
  dashboard: 'Home', lesson: 'Lesson', learn: 'Learn', quiz: 'Quiz', vowels: 'Short vowels',
  wordread: 'Read practice drill', read: 'Read', write: 'Writing', phrases: 'Phrases',
  numbers: 'Numbers', chart: 'Chart', settings: 'Settings',
};
const SUB_LABELS = { flashcard: 'Flashcards', type: 'Type', dialogues: 'Dialogues', stories: 'Stories' };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function featureLabel(feature) {
  const [page, sub] = feature.split(':');
  if (!sub) return PAGE_LABELS[page] || cap(page);
  return SUB_LABELS[sub] || cap(sub);
}

// Writing ids don't name their script: Arabic ones are `${rowId}_${order}`
// for an Arabic row, or `aw_…` for an Arabic word; everything else is Amharic.
const arabicRowIds = new Set(getScript('arabic').ROWS.map(r => r.id));
function writingLanguage(id) {
  if (id.startsWith('aw_')) return 'arabic';
  return arabicRowIds.has(id.slice(0, id.lastIndexOf('_'))) ? 'arabic' : 'amharic';
}

const num = v => Number(v) || 0;
const dash = v => (v > 0 ? v.toLocaleString() : '—');
const fmtDate = d => (d ? new Date(d).toLocaleDateString() : '—');

function getStats(user, language) {
  const c = user.chars?.[language] || {};
  const correct = num(c.correct), wrong = num(c.wrong);
  const writing = (user.writing_ids || []).filter(id => writingLanguage(id) === language).length;
  const level = language === DEFAULT_LANGUAGE
    ? num(user.highest_unlocked_level) || 1
    : num(user.highest_unlocked_levels?.[language]) || (num(c.seen) > 0 ? 1 : null);
  // Feature opens for this script, most used first
  const features = Object.entries(user.activity || {})
    .filter(([k]) => k.startsWith(`${language}|`) && !k.includes(':'))
    .map(([k, n]) => [k.split('|')[1], num(n)])
    .filter(([f]) => f !== 'dashboard' && f !== 'settings')
    .sort((a, b) => b[1] - a[1]);
  const lastActive = user.last_active?.[language] || null;
  const usedScript = num(c.seen) > 0 || writing > 0 || features.length > 0
    || num(user[`phrases_${language}`]) > 0 || num(user[`numbers_${language}`]) > 0 || !!lastActive;
  return {
    mastered: num(c.mastered),
    seen: num(c.seen),
    reviews: num(c.reviews),
    accuracy: correct + wrong > 0 ? Math.round(100 * correct / (correct + wrong)) : null,
    phrases: num(user[`phrases_${language}`]),
    numbers: num(user[`numbers_${language}`]),
    writing,
    reading: language === 'amharic' ? num(user.reading_read) : 0,
    level,
    features,
    lastActive,
    usedScript,
    streak: num(user.streak_count),
    joined: fmtDate(user.created_at),
    lastSeen: lastActive ? fmtDate(lastActive) : fmtDate(user.last_seen),
    location: user.city && user.country ? `${user.city}, ${user.country}` : user.country || '—',
  };
}

function TopFeatures({ features }) {
  if (!features.length) return '—';
  return (
    <span className="admin-top-features">
      {features.slice(0, 3).map(([f, n]) => (
        <span key={f} className="admin-feature-chip">{featureLabel(f)} <b>{n}</b></span>
      ))}
    </span>
  );
}

function StatTile({ label, value, sub }) {
  return (
    <div className="admin-stat">
      <div className="admin-stat-value">{value}</div>
      <div className="admin-stat-label">{label}</div>
      {sub && <div className="admin-stat-sub">{sub}</div>}
    </div>
  );
}

// Daily active users, last 30 days. One series, so no legend; hover shows the day.
function DailyChart({ daily }) {
  const [hover, setHover] = useState(null);
  const days = useMemo(() => {
    const byDay = Object.fromEntries(daily.map(d => [d.day, num(d.users)]));
    const out = [];
    const today = new Date();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      out.push({ key, label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), users: byDay[key] || 0 });
    }
    return out;
  }, [daily]);
  const max = Math.max(1, ...days.map(d => d.users));
  const shown = hover !== null ? days[hover] : null;

  return (
    <div className="admin-chart">
      <div className="admin-chart-head">
        <span>Active users per day, last 30 days</span>
        <span className="admin-chart-readout">
          {shown ? <>{shown.label}: <b>{shown.users}</b> user{shown.users !== 1 ? 's' : ''}</> : <>Peak: <b>{Math.max(0, ...days.map(d => d.users))}</b> · hover a day</>}
        </span>
      </div>
      <div className="admin-chart-bars" onMouseLeave={() => setHover(null)}>
        {days.map((d, i) => (
          <div
            key={d.key}
            className={`admin-chart-col ${hover === i ? 'hover' : ''}`}
            onMouseEnter={() => setHover(i)}
            onClick={() => setHover(i)}
          >
            <div className="admin-chart-bar" style={{ height: `${(d.users / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="admin-chart-axis">
        <span>{days[0].label}</span><span>Today</span>
      </div>
    </div>
  );
}

// Pages, each followed by its tabs (Phrases → Browse / Flashcards / Type …)
function FeatureTable({ features }) {
  if (!features.length) return <p className="admin-empty">No usage recorded yet. It starts counting once the new version is live.</p>;
  const pages = features.filter(f => !f.feature.includes(':'));
  const subsOf = page => features.filter(f => f.feature.startsWith(`${page}:`));
  // Tabs whose page somehow has no row of its own still get listed
  const orphanPages = [...new Set(features.filter(f => f.feature.includes(':')).map(f => f.feature.split(':')[0]))]
    .filter(p => !pages.some(f => f.feature === p))
    .map(p => ({ feature: p, users_7d: 0, users_30d: 0, users_all: 0, opens_30d: 0, opens_all: 0, synthetic: true }));
  const sorted = [...pages, ...orphanPages].sort((a, b) => num(b.users_30d) - num(a.users_30d) || num(b.opens_all) - num(a.opens_all));
  const maxUsers = Math.max(1, ...features.map(f => num(f.users_30d)));

  const row = (f, isSub) => (
    <tr key={f.feature} className={isSub ? 'admin-sub-row' : ''}>
      <td className={isSub ? 'admin-feature-sub' : 'admin-feature-name'}>{featureLabel(f.feature)}</td>
      <td className="admin-center">{f.synthetic ? '' : dash(num(f.users_7d))}</td>
      <td className="admin-bar-cell">
        {!f.synthetic && <>
          <span className="admin-inline-bar" style={{ width: `${Math.max(2, (num(f.users_30d) / maxUsers) * 70)}px` }} />
          <span>{dash(num(f.users_30d))}</span>
        </>}
      </td>
      <td className="admin-center">{f.synthetic ? '' : dash(num(f.users_all))}</td>
      <td className="admin-center">{f.synthetic ? '' : dash(num(f.opens_30d))}</td>
      <td className="admin-center">{f.synthetic ? '' : dash(num(f.opens_all))}</td>
    </tr>
  );

  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr><th>Feature</th><th>Users 7d</th><th>Users 30d</th><th>Users all</th><th>Opens 30d</th><th>Opens all</th></tr>
        </thead>
        <tbody>
          {sorted.flatMap(p => [row(p, false), ...subsOf(p.feature).sort((a, b) => num(b.opens_all) - num(a.opens_all)).map(s => row(s, true))])}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminDashboard() {
  const [allUsers, setAllUsers] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState(DEFAULT_LANGUAGE);
  const [onlyThisScript, setOnlyThisScript] = useState(true);

  useEffect(() => {
    Promise.all([
      loadAllUsersWithProgress().catch(() => []),
      loadAllFeedback().catch(() => []),
      loadActivitySummary().catch(() => null),
    ]).then(([usersData, feedbackData, summaryData]) => {
      setAllUsers(usersData);
      setFeedback(feedbackData);
      setSummary(summaryData);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="page"><p>Loading users…</p></div>;
  if (!allUsers?.length) return <div className="page"><p>No users yet.</p></div>;

  const withStats = allUsers.map(u => ({ user: u, s: getStats(u, language) }));
  const inScript = withStats.filter(x => x.s.usedScript);
  const listed = onlyThisScript ? inScript : withStats;
  // Guests are real anonymous Firebase accounts, same table, split by is_anonymous
  const users  = listed.filter(x => !x.user.is_anonymous);
  const guests = listed.filter(x => x.user.is_anonymous);

  const active = summary?.active?.find(a => a.language === language) || {};
  const features = (summary?.features || []).filter(f => f.language === language);
  const daily = (summary?.daily || []).filter(d => d.language === language);
  const scriptLabel = getScript(language).label;

  // Progress-based reach: how many people have ever touched each part
  const reach = key => inScript.filter(x => x.s[key] > 0).length;

  return (
    <div className="page admin-page">
      <h2 className="page-title"><Wrench size={22} className="page-title-icon" /> Admin</h2>

      <div className="writing-mode-tabs admin-script-tabs">
        {SCRIPTS.map(l => (
          <button key={l} className={`writing-mode-tab ${language === l ? 'active' : ''}`} onClick={() => setLanguage(l)}>
            {getScript(l).label}
            <span className="admin-tab-count">{withStats.filter(x => getStats(x.user, l).usedScript).length}</span>
          </button>
        ))}
      </div>

      <section className="admin-section">
        <h3 className="admin-h3"><Activity size={18} /> Overview: {scriptLabel}</h3>
        <div className="admin-stats">
          <StatTile label="People who used it" value={inScript.length} sub={`${inScript.filter(x => !x.user.is_anonymous).length} signed in · ${inScript.filter(x => x.user.is_anonymous).length} guests`} />
          <StatTile label="Active today" value={num(active.today)} />
          <StatTile label="Active 7 days" value={num(active.week)} />
          <StatTile label="Active 30 days" value={num(active.month)} />
        </div>
        <div className="admin-stats admin-stats-small">
          <StatTile label="Learned letters" value={reach('seen')} />
          <StatTile label="Mastered 1+ letter" value={reach('mastered')} />
          <StatTile label="Practised phrases" value={reach('phrases')} />
          <StatTile label="Practised numbers" value={reach('numbers')} />
          <StatTile label="Practised writing" value={reach('writing')} />
          {language === 'amharic' && <StatTile label="Read sentences" value={reach('reading')} />}
        </div>
        <p className="admin-section-sub">Counts of people, from saved progress (all time). Active counts are from usage tracking, which started 22 Dec 2026, and leave out your own account.</p>
      </section>

      <section className="admin-section">
        <h3 className="admin-h3"><BarChart3 size={18} /> Feature usage</h3>
        <DailyChart daily={daily} />
        <FeatureTable features={features} />
        <p className="admin-section-sub">Users = different people who opened it. Opens = total times opened. Tabs are listed under their page.</p>
      </section>

      <section className="admin-section">
        <h3 className="admin-h3"><Wrench size={18} /> {users.length} signed-in user{users.length !== 1 ? 's' : ''}</h3>
        <label className="admin-filter">
          <input type="checkbox" checked={onlyThisScript} onChange={e => setOnlyThisScript(e.target.checked)} />
          Only people who've used {scriptLabel}
        </label>

        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Location</th>
                <th>Joined</th>
                <th>Level</th>
                <th>Letters <Star size={12} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /></th>
                <th>Accuracy</th>
                <th>Reviews</th>
                <th>Phrases</th>
                <th>Numbers</th>
                <th>Writing</th>
                {language === 'amharic' && <th>Read</th>}
                <th>Most used</th>
                <th>Streak</th>
                <th>Last active</th>
              </tr>
            </thead>
            <tbody>
              {users.map(({ user, s }) => (
                <tr key={user.uid}>
                  <td className="admin-user-cell">
                    <div>
                      <div className="admin-name">{user.display_name || '—'}</div>
                      <div className="admin-email">{user.email || '—'}</div>
                    </div>
                  </td>
                  <td className="admin-center">{s.location}</td>
                  <td className="admin-center">{s.joined}</td>
                  <td className="admin-center">{s.level ? `Lv ${s.level}` : '—'}</td>
                  <td className="admin-center">{s.mastered}<span className="admin-dim">/{s.seen}</span></td>
                  <td className="admin-center">{s.accuracy !== null ? `${s.accuracy}%` : '—'}</td>
                  <td className="admin-center">{dash(s.reviews)}</td>
                  <td className="admin-center">{dash(s.phrases)}</td>
                  <td className="admin-center">{dash(s.numbers)}</td>
                  <td className="admin-center">{dash(s.writing)}</td>
                  {language === 'amharic' && <td className="admin-center">{dash(s.reading)}</td>}
                  <td><TopFeatures features={s.features} /></td>
                  <td className="admin-center">{s.streak > 0 ? <><Flame size={14} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /> {s.streak}</> : '—'}</td>
                  <td className="admin-center">{s.lastSeen}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="admin-section-sub">Letters = mastered / seen. Phrases, Numbers, Writing = how many different items practised. Most used = pages opened most (since 22 Dec).</p>
      </section>

      <section className="admin-section">
        <h3 className="admin-h3"><Users size={18} /> {guests.length} guest{guests.length !== 1 ? 's' : ''}</h3>
        <p className="admin-section-sub">Anonymous accounts that never signed in with Google.</p>

        {!guests.length ? <p>No guests here yet.</p> : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Anon ID</th>
                  <th>Location</th>
                  <th>Joined</th>
                  <th>Level</th>
                  <th>Letters <Star size={12} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /></th>
                  <th>Reviews</th>
                  <th>Phrases</th>
                  <th>Numbers</th>
                  <th>Writing</th>
                  <th>Most used</th>
                  <th>Last active</th>
                </tr>
              </thead>
              <tbody>
                {guests.map(({ user, s }) => (
                  <tr key={user.uid}>
                    <td className="admin-anon-id">{user.uid.slice(0, 8)}</td>
                    <td className="admin-center">{s.location}</td>
                    <td className="admin-center">{s.joined}</td>
                    <td className="admin-center">{s.level ? `Lv ${s.level}` : '—'}</td>
                    <td className="admin-center">{s.mastered}<span className="admin-dim">/{s.seen}</span></td>
                    <td className="admin-center">{dash(s.reviews)}</td>
                    <td className="admin-center">{dash(s.phrases)}</td>
                    <td className="admin-center">{dash(s.numbers)}</td>
                    <td className="admin-center">{dash(s.writing)}</td>
                    <td><TopFeatures features={s.features} /></td>
                    <td className="admin-center">{s.lastSeen}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-section">
        <h3 className="admin-h3"><MessageCircle size={18} /> Feedback: {feedback?.length || 0} submission{feedback?.length !== 1 ? 's' : ''}</h3>
        <p className="admin-section-sub">From the Settings page, both scripts, guests and signed-in users alike.</p>

        {!feedback?.length ? <p>No feedback yet.</p> : (
          <div className="admin-feedback-list">
            {feedback.map(f => (
              <div key={f.id} className="admin-feedback-card">
                <p className="admin-feedback-message">{f.message}</p>
                <div className="admin-feedback-meta">
                  <span>{f.display_name || f.email || (f.anon_id ? `guest ${f.anon_id.slice(0, 8)}` : 'guest')}</span>
                  <span>{new Date(f.created_at).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
