import { shuffle } from './quiz.js';
import { isWritingMastered, getWritingWeight } from './writingProgress.js';

export const WORD_SESSION_SIZE = 8;

/** How much a word needs practice: its own weight plus its weakest shape's. */
function wordNeed(word, writingProgress, script) {
  const parts = script.splitWord?.(word.text) || [];
  const weakestShape = Math.max(0, ...parts.map(p => getWritingWeight(writingProgress, p.charId)));
  return getWritingWeight(writingProgress, word.id) + weakestShape;
}

const pick = (arr, rand) => arr[Math.floor(rand() * arr.length)];

/**
 * A made-up string of known letters, built so `target` (one letter shape, e.g.
 * final ج) lands in exactly its position: "Join these letters: ب · ي · ج".
 * It doesn't need to be a real word: the learner is shown the letters, so
 * there's one right answer (unlike prompting a made-up word by its sound,
 * where unwritten short vowels make the spelling ambiguous).
 *
 * Positions follow the joining rules (see splitWord in arabic.js):
 *   initial: first letter, followed by another letter
 *   medial:  after a letter that connects forward, followed by another letter
 *   final:   last letter, after a letter that connects forward
 *   isolated: last letter after a non-connector (ا د ذ ر ز و), as in باب, رز;
 *             or, for a non-connector itself, the first letter (ابن)
 * ة and ى only ever end a word, and are never used as filler letters.
 * Returns null if the known letters can't produce the shape yet.
 */
export function makeJoinItem(target, knownRows, script, rand = Math.random) {
  const row = script.getRowById(target.rowId);
  if (!row) return null;
  const connects = r => r.forms.some(f => f.order === 2);       // joins the next letter
  const fillers = knownRows.filter(r => !r.wordFinalOnly && r.id !== row.id);
  const connectors = fillers.filter(connects);
  const nonConnectors = fillers.filter(r => !connects(r));
  const any = () => pick(fillers, rand);

  let letters;
  switch (target.order) {
    case 2: // initial
      if (fillers.length === 0) return null;
      letters = [row, any(), ...(rand() < 0.5 ? [any()] : [])];
      break;
    case 3: // medial
      if (connectors.length === 0) return null;
      letters = [...(rand() < 0.4 && fillers.length ? [any()] : []), pick(connectors, rand), row, any()];
      break;
    case 4: // final
      if (connectors.length === 0) return null;
      letters = [...(rand() < 0.5 && fillers.length ? [any()] : []), pick(connectors, rand), row];
      break;
    case 1: { // isolated
      // A non-connector (ا د ذ ر ز و) is also isolated at the start of a word,
      // since it doesn't join the next letter (the ا in ابن)
      const atStart = !connects(row) && !row.wordFinalOnly && fillers.length > 0;
      const afterNonConnector = nonConnectors.length > 0;
      if (!atStart && !afterNonConnector) return null;
      letters = (atStart && (!afterNonConnector || rand() < 0.5))
        ? [row, any()]
        : [...(rand() < 0.5 && fillers.length ? [any()] : []), pick(nonConnectors, rand), row];
      break;
    }
    default:
      return null;
  }

  const text = letters.map(r => r.baseName).join('');
  const parts = script.splitWord(text);
  // A filler can change what comes before the target (e.g. an extra letter
  // before a non-connector), so confirm the target really got its shape
  if (!parts || !parts.some(p => p.charId === target.id)) return null;
  return { kind: 'join', text, parts, targetId: target.id };
}

/**
 * One Arabic writing Quiz session (decided 2026-12-18):
 * - Half real words ("write bayt": recall and spelling), weakest first. A level
 *   with too few words gets joins instead.
 * - Half generated "join these letters" items, each targeting one letter shape
 *   the learner needs most: unmastered shapes first, and among those, shapes
 *   no real word contains (they get no other practice), then by weakness.
 *   These replace the old single-shape questions; isolated forms are
 *   practised in context (after a non-connector) instead of on their own.
 * - Words and joins alternate (random which comes first), so neither bunches.
 * Every shape in either kind gets credit, so all 104 shapes are reachable.
 */
export function buildWritingSession(words, chars, writingProgress, script, includeExtended, rand = Math.random) {
  const usable = chars.filter(c => includeExtended || !script.getRowById(c.rowId)?.extended);
  const knownRows = [...new Set(usable.map(c => c.rowId))].map(id => script.getRowById(id)).filter(Boolean);

  const size = WORD_SESSION_SIZE;
  const wordSlots = Math.min(Math.floor(size / 2), words.length);
  const joinSlots = size - wordSlots;

  const pickedWords = shuffle([...words])
    .sort((a, b) => wordNeed(b, writingProgress, script) - wordNeed(a, writingProgress, script))
    .slice(0, wordSlots)
    .map(w => ({ kind: 'word', word: w }));

  // Join targets: unmastered before mastered, uncovered before covered, weakest first
  const covered = new Set(words.flatMap(w => (script.splitWord(w.text) || []).map(p => p.charId)));
  const priority = c => (isWritingMastered(writingProgress, c.id) ? 0 : 100)
    + (covered.has(c.id) ? 0 : 20)
    + getWritingWeight(writingProgress, c.id)
    + rand();                                              // tie-break randomly
  const targets = [...usable].sort((a, b) => priority(b) - priority(a));
  const joins = [];
  for (const t of targets) {
    if (joins.length >= joinSlots) break;
    let item = null;
    for (let tries = 0; tries < 6 && !item; tries++) item = makeJoinItem(t, knownRows, script, rand);
    if (item) joins.push(item);
  }

  // Alternate, starting with either kind
  const a = rand() < 0.5 ? pickedWords : joins;
  const b = a === pickedWords ? joins : pickedWords;
  const session = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i]) session.push(a[i]);
    if (b[i]) session.push(b[i]);
  }
  return session;
}
