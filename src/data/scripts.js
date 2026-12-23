// Registry mapping a `language` id to its script data source and display
// metadata. Components should resolve their data via `getScript(language)`
// instead of importing fidel.js/arabic.js directly, so the same component
// (LearnMode, LessonMode, QuizMode, WritingPractice, MatchingGame) works for
// any registered script.

import * as fidel from './fidel.js';
import * as arabic from './arabic.js';
import { LEVEL_WORDS } from './levelWords.js';
import { ARABIC_LEVEL_WORDS } from './arabicLevelWords.js';
import * as amharicPhrases from './amharicPhrases.js';
import { ARABIC_PHRASES, ARABIC_CATEGORIES, ARABIC_CATEGORY_ORDER } from './arabicPhrases.js';

// ─── Phrase sets (the shared Phrases page, CommonPhrases.jsx) ─────────────────
// Each script describes its phrases in one common shape so the page needs no
// per-script branches beyond the keyboard guide. Every phrase gets `text`
// (the phrase in its own script) and `requiredLevel` (the level it unlocks at).

// Every fully-correct typed answer. Amharic's `amharic` is sometimes an
// abbreviated "male / femaleSuffix" display string, so the male form and any
// gendered/formal/group variants come from their dedicated fields.
function amharicVariants(phrase) {
  const male = phrase.femaleAmharic ? phrase.amharic.split(' / ')[0] : phrase.amharic;
  return [male, phrase.femaleAmharic, phrase.formalAmharic, phrase.groupAmharic].filter(Boolean);
}

const ARABIC_MARKS_RE = /[\u064B-\u065F\u0670\u0640]/g; // vowel marks + tatweel

// Marks each dialect node `ready` if any phrase or letter has content for it,
// counting content keyed by its parent group (which its countries inherit)
function markReady(nodes) {
  const has = id => ARABIC_PHRASES.some(p => p.dialects?.[id]) || arabic.ARABIC_ROWS.some(r => r.dialectNotes?.[id]);
  return nodes.map(n => {
    if (!n.children) return { ...n, ready: n.id === 'none' || has(n.id) };
    // countries inherit the group's beta flag (content not yet natively reviewed)
    const children = n.children.map(c => ({ ...c, parent: n.id, beta: c.beta ?? n.beta, ready: has(c.id) || has(n.id) }));
    return { ...n, children, ready: has(n.id) || children.some(c => c.ready) };
  });
}

const AMHARIC_PHRASE_SET = {
  label: 'Amharic',
  phrases: amharicPhrases.PHRASES.map(p => ({ ...p, text: p.amharic })),
  categories: amharicPhrases.CATEGORIES,
  categoryOrder: amharicPhrases.CATEGORY_ORDER,
  variants: amharicVariants,
  // Compare Ethiopic script + spaces only
  normalize: str => str.replace(/[^ሀ-᎟ⶀ-⷟ ]/g, '').replace(/\s+/g, ' ').trim(),
  inputLang: 'am',
  placeholder: 'type Amharic here…',
  // High scores predate multi-script support, so Amharic keeps bare keys
  scoreKey: key => String(key),
  ownsScoreKey: key => !String(key).includes(':'),
  testPassed: progress => !!progress.phraseTestPassed,
  hasVowelToggle: false,
  dialects: [],
};

const ARABIC_PHRASE_SET = {
  label: 'Arabic',
  phrases: ARABIC_PHRASES.map(p => ({ ...p, text: p.arabic, requiredLevel: arabic.getTextLevel(p.arabic) })),
  categories: ARABIC_CATEGORIES,
  categoryOrder: ARABIC_CATEGORY_ORDER,
  variants: phrase => [phrase.arabic],
  // Typed answers: ignore vowel marks and tatweel (few people type them), and
  // accept a bare alif for أ إ آ ٱ since typing hamza is fiddly on most keyboards.
  normalize: str => str.replace(ARABIC_MARKS_RE, '').replace(/[أإآٱ]/g, 'ا')
    .replace(/[^\u0621-\u064A ]/g, '').replace(/\s+/g, ' ').trim(),
  inputLang: 'ar',
  placeholder: 'اكتب هنا… (type Arabic here)',
  // Stored in the same high-score maps as Amharic, under "arabic:" keys
  scoreKey: key => `arabic:${key}`,
  ownsScoreKey: key => String(key).startsWith('arabic:'),
  // No separate saved flag (that column is Amharic's): passed = any Arabic
  // final-test best at or above the pass mark.
  testPassed: progress => Object.entries(progress.phraseTestHighScores || {})
    .some(([k, v]) => k.startsWith('arabic:') && v.pct >= 0.85),
  hasVowelToggle: true,
  stripVowels: str => str.replace(ARABIC_MARKS_RE, ''),
  about: 'Scripts by Sun teaches Modern Standard Arabic (الفُصْحَى, al-fuSHaa): the Arabic of books, news, signs and official writing, the same in every Arab country. Day to day, people speak a regional dialect, which can sound quite different. Choose your dialect to also see, in writing, how it says the phrases that differ (and, on letter cards, how it pronounces some letters). Phrases marked FORMAL are correct standard Arabic that people rarely say in conversation.',
  // "Your dialect" options. All are offered; `ready` is false until a dialect
  // has notes written, and the pickers label those "coming soon".
  // "Your dialect" options, as a tree (decided 2026-12-21): a group (Levantine,
  // Gulf, Sudanic, Maghrebi) has `children`, one per country, and the learner
  // picks a country; Egyptian and Iraqi are single countries with no sub-step.
  // Content (phrase `dialects`, letter `dialectNotes`) can be keyed by a group
  // id, which every country in it inherits, or by a country id to override it
  // where that country differs. `ready` = there's content for it (own or
  // inherited); the pickers label the rest "coming soon". `beta` = written
  // but not yet checked by a native speaker; shown as a "beta" tag.
  dialects: markReady([
    { id: 'none',  label: 'None', flags: [], countries: '' },
    { id: 'egy',   label: 'Egyptian', flags: ['🇪🇬'], countries: 'Egypt', beta: true },
    { id: 'lev',   label: 'Levantine', flags: ['🇱🇧', '🇸🇾', '🇵🇸', '🇯🇴'], countries: 'Lebanon, Syria, Palestine, Jordan', beta: true, children: [
      { id: 'lb', label: 'Lebanese',    flags: ['🇱🇧'], countries: 'Lebanon' },
      { id: 'sy', label: 'Syrian',      flags: ['🇸🇾'], countries: 'Syria' },
      { id: 'ps', label: 'Palestinian', flags: ['🇵🇸'], countries: 'Palestine' },
      { id: 'jo', label: 'Jordanian',   flags: ['🇯🇴'], countries: 'Jordan' },
    ] },
    { id: 'gulf',  label: 'Gulf', flags: ['🇸🇦', '🇦🇪', '🇰🇼', '🇶🇦'], countries: 'Saudi Arabia, UAE, Kuwait, Qatar, Bahrain, Oman, Yemen', beta: true, children: [
      { id: 'sa', label: 'Saudi',    flags: ['🇸🇦'], countries: 'Saudi Arabia' },
      { id: 'ae', label: 'Emirati',  flags: ['🇦🇪'], countries: 'UAE' },
      { id: 'kw', label: 'Kuwaiti',  flags: ['🇰🇼'], countries: 'Kuwait' },
      { id: 'qa', label: 'Qatari',   flags: ['🇶🇦'], countries: 'Qatar' },
      { id: 'bh', label: 'Bahraini', flags: ['🇧🇭'], countries: 'Bahrain' },
      { id: 'om', label: 'Omani',    flags: ['🇴🇲'], countries: 'Oman' },
      { id: 'ye', label: 'Yemeni',   flags: ['🇾🇪'], countries: 'Yemen' },
    ] },
    { id: 'iraq',  label: 'Iraqi', flags: ['🇮🇶'], countries: 'Iraq' },
    { id: 'sudan', label: 'Sudanic', flags: ['🇸🇩', '🇹🇩'], countries: 'Sudan, Chad', children: [
      { id: 'sd', label: 'Sudanese', flags: ['🇸🇩'], countries: 'Sudan' },
      { id: 'td', label: 'Chadian',  flags: ['🇹🇩'], countries: 'Chad' },
    ] },
    // Moroccan, Algerian and Tunisian differ a lot in everyday phrases, so a
    // single "Maghrebi" line couldn't represent them (why this became a tree)
    { id: 'magh',  label: 'Maghrebi', flags: ['🇲🇦', '🇩🇿', '🇹🇳', '🇱🇾'], countries: 'Morocco, Algeria, Tunisia, Libya, Mauritania', children: [
      { id: 'ma', label: 'Moroccan',    flags: ['🇲🇦'], countries: 'Morocco' },
      { id: 'dz', label: 'Algerian',    flags: ['🇩🇿'], countries: 'Algeria' },
      { id: 'tn', label: 'Tunisian',    flags: ['🇹🇳'], countries: 'Tunisia' },
      { id: 'ly', label: 'Libyan',      flags: ['🇱🇾'], countries: 'Libya' },
      { id: 'mr', label: 'Mauritanian', flags: ['🇲🇷'], countries: 'Mauritania (Hassaniya)' },
    ] },
  ]),
};

export const SCRIPTS = {
  amharic: {
    id: 'amharic',
    label: 'Amharic (ፊደል)',
    shortLabel: 'Amharic',
    flag: '🇪🇹',
    dir: 'ltr',
    font: "'Noto Sans Ethiopic', sans-serif",
    hasExtended: true, // archaic/labiovelar rows, gated by the "extended chars" setting
    // Settings → "Extended characters" description for this script
    // Read tab (sentences, dialogues, stories) unlocks at this level: reaching
    // Level 6 guarantees ~85% of Levels 1-5, most of the alphabet
    READ_MIN_LEVEL: 6,
    EXTENDED_SETTING_DESC: 'Adds labiovelar (ቋ, ጓ, ኋ, ኳ) and archaic (ኸ) character families to lessons and quizzes. Each labiovelar family has 5 orders: only the wa-form appears in common words; the other orders are rare. Off by default.',
    FORM_META: fidel.VOWEL_ORDERS,
    FORMS_EXPLAINER: fidel.FORMS_EXPLAINER,
    // Level 1 lesson opens with an explainer of the 7 vowel orders, and every
    // character card names its order ("4th order").
    FORMS_INTRO: fidel.FORMS_INTRO,
    showFormLabel: true,
    formLabelSuffix: ' order',
    REFERENCE: fidel.PUNCTUATION, // supplementary reading content, not part of the quiz/mastery flow
    LEVELS: fidel.LEVELS,
    ROWS: fidel.FIDEL_ROWS,
    LEVEL_WORDS, // Read Practice's word-drill content, keyed by level number
    hasPhrases: true, // gates the Dashboard "Flashcards" quick-start button
    PHRASE_SET: AMHARIC_PHRASE_SET,
    getAllChars: fidel.getAllChars,
    getLevelChars: fidel.getLevelChars,
    getRowChars: fidel.getRowChars,
    getRowById: fidel.getRowById,
    getLevelForRow: fidel.getLevelForRow,
    getLevelRows: fidel.getLevelRows,
  },
  arabic: {
    id: 'arabic',
    label: 'Arabic (ابجدية)',
    shortLabel: 'Arabic',
    // Launched as beta (2026-12-22): content not yet checked by a native
    // speaker. Shown as a "Beta" tag wherever a script is chosen.
    beta: true,
    flag: '🇸🇦',
    dir: 'rtl',
    font: "'Noto Naskh Arabic', serif",
    hasExtended: true, // only the rare hamza seats ؤ ئ, gated by the "extended chars" setting
    // Level 6, like Amharic: with the final 2026-12-18 order every common
    // letter (including ع, Level 5, and the main hamza letters, Level 3) is in
    // by then; Level 7 only adds the four "heavy" letters.
    READ_MIN_LEVEL: 6,
    // No Arabic reading content yet: the Read tab shows a coming-soon screen
    hasReadContent: false,
    EXTENDED_SETTING_DESC: 'Adds the two rarer hamza letters, ؤ (on waw) and ئ (on a dotless ya), to lessons and quizzes. Which seat a hamza takes follows rules with exceptions, so these are optional and come in Level 7. The common hamza letters (ء أ إ آ) are always taught, in Level 3. Off by default.',
    FORM_META: arabic.POSITION_FORMS,
    FORMS_EXPLAINER: arabic.FORMS_EXPLAINER,
    REFERENCE: arabic.DIACRITICS, // supplementary reading content, not part of the quiz/mastery flow
    LEVELS: arabic.LEVELS,
    ROWS: arabic.ARABIC_ROWS,
    // Grouped by level automatically from each word's letters (arabicLevelWords.js)
    LEVEL_WORDS: ARABIC_LEVEL_WORDS,
    hasPhrases: true, // gates the Dashboard "Flashcards" quick-start button
    PHRASE_SET: ARABIC_PHRASE_SET,
    getAllChars: arabic.getAllChars,
    getLevelChars: arabic.getLevelChars,
    getRowChars: arabic.getRowChars,
    getRowById: arabic.getRowById,
    getLevelForRow: arabic.getLevelForRow,
    getLevelRows: arabic.getLevelRows,
    // Only Arabic needs this: a row's positional forms all sound identical,
    // and the audio has to say *something* pronounceable for a bare
    // consonant — see the function's own comment in arabic.js. Amharic has
    // no equivalent (each form's `char` is already the exact sound to
    // speak), so call sites should use `script.getAudioText?.(row)`.
    getAudioText: arabic.getAudioText,
    // FullChart.jsx's "Extended" section info box — Amharic instead splits
    // its supplementary rows into two named categories (labiovelar/archaic,
    // each with its own explainer), handled as a special case there rather
    // than through this generic field, since forcing both shapes through
    // one interface would be more confusing than a single `if` branch.
    EXTENDED_INFO: arabic.EXTENDED_INFO,
    // Between-level mini-lessons (short vowels etc.) — Dashboard renders one
    // card per entry right after its `afterLevel`. Amharic has none: each
    // Fidel character already spells out its own vowel.
    // Level 1 lesson opens with an explainer of isolated vs connected shapes,
    // and every letter card names its form ("Initial form").
    FORMS_INTRO: arabic.FORMS_INTRO,
    isNonConnector: arabic.isNonConnector, // letter cards tag ا د ذ ر ز و etc.
    // "Break it apart" lesson step (connected reading): explicit word lists
    // per level, falling back to LEVEL_WORDS with vowels stripped.
    BREAK_APART_WORDS: arabic.BREAK_APART_WORDS,
    splitWord: arabic.splitWord,
    showFormLabel: true,
    formLabelSuffix: ' form',
    VOWEL_LESSONS: arabic.VOWEL_LESSONS,
    SHORT_VOWELS: arabic.SHORT_VOWELS,
    getVowelLessonSyllables: arabic.getVowelLessonSyllables,
  },
};

export const DEFAULT_LANGUAGE = 'amharic';

export function getScript(language) {
  return SCRIPTS[language] || SCRIPTS[DEFAULT_LANGUAGE];
}
