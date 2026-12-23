// "Your dialect" (Arabic): a per-device preference, read by the Phrases page
// and Settings. Phrases are always taught in Modern Standard Arabic; choosing
// a dialect only adds written notes: an "In Egyptian: …" line under phrases
// the dialect says differently, and a note on letter cards it pronounces
// differently (ج as "g", etc.). No audio, never quizzed. Asked once right after
// picking Arabic (LanguagePicker), changeable in Settings and on Phrases. Decided 2026-12-18 after
// trying full dialect phrase sets with generated audio, which were too hard to
// get right and to verify.

const KEY = 'phrases_dialect';

// Levantine, Gulf and Sudanic used to have a country step (until 2026-12-22);
// a saved country from then maps to its group.
const FORMER_COUNTRIES = {
  lb: 'lev', sy: 'lev', ps: 'lev', jo: 'lev', sd: 'sudan', td: 'sudan',
  sa: 'gulf', ae: 'gulf', kw: 'gulf', qa: 'gulf', bh: 'gulf', om: 'gulf', ye: 'gulf',
};

export function loadDialect() {
  try {
    const d = localStorage.getItem(KEY) || 'none';
    return FORMER_COUNTRIES[d] || d;
  } catch { return 'none'; }
}

/** Whether the learner has ever answered the dialect question on this device
 *  (any answer, including "Just Standard Arabic"). */
export function hasChosenDialect() {
  try { return localStorage.getItem(KEY) !== null; } catch { return true; }
}

export function saveDialect(dialect) {
  try { localStorage.setItem(KEY, dialect); } catch { /* storage unavailable: preference lasts for this visit only */ }
}

/** Find a dialect node (group or country) by id in a PHRASE_SET.dialects tree. */
export function findDialect(tree, id) {
  for (const n of tree || []) {
    if (n.id === id) return n;
    const c = n.children?.find(x => x.id === id);
    if (c) return c;
  }
  return null;
}

/** Every id a learner can actually choose: single-country nodes and countries
 *  inside groups (a group itself isn't a choice, its countries are). */
export function selectableIds(tree) {
  return (tree || []).flatMap(n => (n.children ? n.children.map(c => c.id) : [n.id]));
}

/** A dialect's version of something keyed by dialect id (a phrase's `dialects`,
 *  a letter's `dialectNotes`): the country's own entry, else its group's. */
export function dialectEntry(map, tree, id) {
  if (!map || !id || id === 'none') return undefined;
  if (map[id] !== undefined) return map[id];
  const parent = findDialect(tree, id)?.parent;
  return parent ? map[parent] : undefined;
}
