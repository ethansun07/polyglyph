import { getLevelChars } from '../data/fidel.js';
import { getScript, DEFAULT_LANGUAGE } from '../data/scripts.js';

const STORAGE_KEY = 'amharic_fidel_v1';

// ─── Per-language storage keys ────────────────────────────────────────────────
// DEFAULT_LANGUAGE (currently 'amharic') is the one script old enough to have
// existing users' progress saved under bare field names (`chars`,
// `highestUnlockedLevel`) — that shape can't change without migrating every
// saved localStorage/cloud record. Every other script, present or future,
// gets its field name derived from its own id, so adding a new script here
// never means editing this function.
export function getLangCharsField(language) {
  return language === DEFAULT_LANGUAGE ? 'chars' : `${language}Chars`;
}
export function getLangHighestField(language) {
  return language === DEFAULT_LANGUAGE ? 'highestUnlockedLevel' : `${language}HighestUnlockedLevel`;
}

// ─── Mastery thresholds ───────────────────────────────────────────────────────
const MASTERY_NET = 5;              // correct − wrong must reach this
const LEVEL_UNLOCK_THRESHOLD = 0.85; // 85% of prev level must be mastered

// ─── SRS intervals (days per streak level) ───────────────────────────────────
const SRS_INTERVALS = [1, 3, 7, 14, 30, 60];

// ─── Load / Save / Reset ─────────────────────────────────────────────────────
export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      const def = makeDefaultProgress();
      return { ...def, ...saved, settings: { ...def.settings, ...saved.settings } };
    }
  } catch {
    // corrupt storage — start fresh
  }
  return makeDefaultProgress();
}

export function saveProgress(p) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
}

export function resetProgress() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem('amharic_word_drills_seen');
}

export function makeDefaultProgress() {
  return {
    chars: {},   // { [charId]: { seen, correct, wrong, mastered, lastSeen } } — DEFAULT_LANGUAGE
    // Non-default scripts (e.g. `arabicChars`) intentionally have no entry
    // here — getCharState/recordAnswer fall back to `{}` for any field that
    // isn't present yet, so a new script never needs this object touched.
    streak: { lastDate: null, count: 0 },
    // No `activeLanguage` here on purpose — its absence is exactly the
    // signal App.jsx uses to show the first-run script picker. It gets set
    // (even to DEFAULT_LANGUAGE) the moment a user picks one, either there
    // or later via the header switcher; anything reading it before that
    // should fall back to DEFAULT_LANGUAGE itself, not bake it in here.
    settings: { audioEnabled: true, englishFallback: true, extendedChars: false },
    phraseTestPassed: false,
  };
}

// ─── Individual character state ───────────────────────────────────────────────
const DEFAULT_CHAR = { seen: 0, correct: 0, wrong: 0, mastered: false, lastSeen: null, streak: 0, interval: 0, due: 0 };

export function getCharState(progress, charId, language = DEFAULT_LANGUAGE) {
  const bucket = progress[getLangCharsField(language)] || {};
  const s = bucket[charId] || { ...DEFAULT_CHAR };
  return s.wrong > s.correct ? { ...s, wrong: s.correct } : s;
}

export function getCharNet(progress, charId, language = DEFAULT_LANGUAGE) {
  const s = getCharState(progress, charId, language);
  return Math.max(0, s.correct - s.wrong);
}

export function recordAnswer(progress, charId, wasCorrect, language = DEFAULT_LANGUAGE) {
  const prev = getCharState(progress, charId, language);
  const now = Date.now();

  const seen    = prev.seen + 1;
  const correct = prev.correct + (wasCorrect ? 1 : 0);
  const wrong   = prev.wrong   + (wasCorrect ? 0 : 1);
  const mastered = Math.max(0, correct - wrong) >= MASTERY_NET;

  const streak = wasCorrect ? (prev.streak || 0) + 1 : 0;
  const idx = Math.min(streak - 1, SRS_INTERVALS.length - 1);
  const interval = wasCorrect ? SRS_INTERVALS[Math.max(0, idx)] : 0;
  const due = wasCorrect ? now + interval * 86_400_000 : now;

  const charsField = getLangCharsField(language);
  return {
    ...progress,
    [charsField]: {
      ...progress[charsField],
      [charId]: { seen, correct, wrong, mastered, lastSeen: new Date().toISOString(), streak, interval, due },
    },
  };
}

export function isCharMastered(progress, charId, language = DEFAULT_LANGUAGE) {
  const s = getCharState(progress, charId, language);
  return s.seen > 0 && getCharNet(progress, charId, language) >= MASTERY_NET;
}

// ─── Vowel-lesson gate (Arabic) ───────────────────────────────────────────────
// A between-level vowel lesson (VOWEL_LESSONS in arabic.js) must be PASSED,
// not mastered, before the level after it unlocks: short vowels are a small
// closed system that every later word drill keeps practicing anyway.
// "Passed" = at least 75% of its syllables (9 of 12) answered right more often
// than wrong, derived from the answers the lesson already records, so no new
// stored field is needed.
const VOWEL_PASS_THRESHOLD = 0.75;

/** The vowel lesson (if any) that sits right before `levelNum`. */
export function getVowelLessonGate(levelNum, language = DEFAULT_LANGUAGE) {
  return (getScript(language).VOWEL_LESSONS || []).find(l => l.afterLevel === levelNum - 1) || null;
}

export function getVowelLessonResult(progress, lesson, language = DEFAULT_LANGUAGE) {
  const syllables = getScript(language).getVowelLessonSyllables(lesson);
  const right = syllables.filter(s => {
    const st = getCharState(progress, s.id, language);
    return st.correct > st.wrong;
  }).length;
  const needed = Math.ceil(syllables.length * VOWEL_PASS_THRESHOLD);
  return { right, total: syllables.length, needed, passed: right >= needed };
}

// ─── Level unlock logic ───────────────────────────────────────────────────────
/** Enough of level `levelNum`'s characters mastered to move past it. */
export function isLevelLettersMastered(progress, levelNum, language = DEFAULT_LANGUAGE) {
  const chars = getScript(language).getLevelChars(levelNum);
  if (chars.length === 0) return false;
  const masteredCount = chars.filter(c => isCharMastered(progress, c.id, language)).length;
  return masteredCount / chars.length >= LEVEL_UNLOCK_THRESHOLD;
}

export function isLevelUnlocked(progress, levelNum, language = DEFAULT_LANGUAGE) {
  if (levelNum === 1) return true;
  // Once unlocked, stays unlocked
  if (levelNum <= (progress[getLangHighestField(language)] || 1)) return true;
  if (!isLevelLettersMastered(progress, levelNum - 1, language)) return false;
  const gate = getVowelLessonGate(levelNum, language);
  return !gate || getVowelLessonResult(progress, gate, language).passed;
}

/** Highest level that is currently unlocked (never decreases). */
export function getHighestUnlockedLevel(progress, language = DEFAULT_LANGUAGE) {
  let highest = 1;
  for (const lvl of getScript(language).LEVELS) {
    if (isLevelUnlocked(progress, lvl.level, language)) highest = lvl.level;
    else break;
  }
  return highest;
}

/** All unlocked level numbers. */
export function getUnlockedLevels(progress, language = DEFAULT_LANGUAGE) {
  return getScript(language).LEVELS.filter(l => isLevelUnlocked(progress, l.level, language)).map(l => l.level);
}

// Read mode is genuinely unusable before a learner can decode most of the
// alphabet — gate on reaching this level (not full Level 7 mastery, and not
// the Common Phrases Final Test, which is a vocabulary check, not a
// decoding one). "Reached" Level N only guarantees ~85% mastery of levels
// 1..N-1 (the unlock threshold), not full mastery, so this needs to sit a
// level or two above the naive halfway point to actually guarantee "most of
// the alphabet": reaching Level 6 guarantees ~85% of levels 1-5 (~62% of all
// 231 core characters) is mastered, vs. only ~49% at Level 5.
const READ_MODE_MIN_LEVEL = 6;

// Per script: each script sets its own READ_MIN_LEVEL in scripts.js (Amharic
// 6, Arabic 7). Defaults to Amharic so existing callers are unchanged.
export function isReadModeUnlocked(progress, language = 'amharic') {
  const min = getScript(language).READ_MIN_LEVEL ?? READ_MODE_MIN_LEVEL;
  return getHighestUnlockedLevel(progress, language) >= min;
}

// ─── Stats helpers ────────────────────────────────────────────────────────────
export function getLevelProgress(progress, levelNum, language = DEFAULT_LANGUAGE) {
  const chars = getScript(language).getLevelChars(levelNum);
  const total = chars.length;
  const mastered = chars.filter(c => isCharMastered(progress, c.id, language)).length;
  const seen = chars.filter(c => getCharState(progress, c.id, language).seen > 0).length;
  return { total, mastered, seen, pct: total > 0 ? mastered / total : 0 };
}

export function getTotalStats(progress, language = DEFAULT_LANGUAGE) {
  const allChars = getScript(language).getAllChars();
  const total = allChars.length;
  const mastered = allChars.filter(c => isCharMastered(progress, c.id, language)).length;
  const seen = allChars.filter(c => getCharState(progress, c.id, language).seen > 0).length;
  const totalCorrect = allChars.reduce((s, c) => s + getCharState(progress, c.id, language).correct, 0);
  const totalSeen = allChars.reduce((s, c) => s + getCharState(progress, c.id, language).seen, 0);
  return {
    total,
    mastered,
    seen,
    accuracy: totalSeen > 0 ? totalCorrect / totalSeen : 0,
  };
}

// ─── Level 7 mastery ─────────────────────────────────────────────────────────
// Gates Amharic-only content (Common Phrases Final Test) — hardcodes
// 'amharic' for the same reason isReadModeUnlocked does above.

export function isLevel7Mastered(progress) {
  const level7Chars = getLevelChars(7);
  if (level7Chars.length === 0) return false;
  const masteredCount = level7Chars.filter(c => isCharMastered(progress, c.id, 'amharic')).length;
  return masteredCount / level7Chars.length >= LEVEL_UNLOCK_THRESHOLD;
}

// ─── Streak ───────────────────────────────────────────────────────────────────
export function updateStreak(progress) {
  const today = new Date().toDateString();
  if (progress.streak?.lastDate === today) return progress; // already updated today

  const yesterday = new Date(Date.now() - 86_400_000).toDateString();
  const isConsecutive = progress.streak?.lastDate === yesterday;
  const newCount = isConsecutive ? (progress.streak.count || 0) + 1 : 1;

  return { ...progress, streak: { lastDate: today, count: newCount } };
}
