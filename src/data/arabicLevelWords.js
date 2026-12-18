// Word reading drill words per level — mirrors src/data/levelWords.js's
// shape and mechanic (real word, correct romanization + 2 vowel-swapped
// distractors, English meaning) but for Arabic.
//
// Real, unvocalized Arabic text doesn't carry short-vowel information at
// all (a fluent reader infers it from vocabulary knowledge — see the
// DIACRITICS reference content in arabic.js), so every word here is fully
// vocalized (harakat included) the way beginner/children's reading
// material always is — otherwise there'd be nothing to "sound out".
//
// Levels are computed, not hand-assigned: each word lands in the level where
// its last letter is taught (getTextLevel in arabic.js), so reordering the
// alphabet levels never leaves a word using letters the learner hasn't met.
// (The original hand-tagged lists broke when the order changed on 2026-12-18.)
// The Level 1-2 words were added then, once ن ل م و ي ه came early.
// NEEDS NATIVE-SPEAKER REVIEW.
//
// Field names deliberately differ from levelWords.js's `amharic` field
// (this file uses `text` instead) — see the comment on
// WordReadingExercise.jsx's getWordText for why: adding a same-named field
// with different-script content to the existing, working Amharic data
// shape felt riskier than just teaching the one shared component to look
// for either name.

import { getTextLevel } from './arabic.js';

const ARABIC_WORDS = [
  // Level 1 letters: ا ب ت ث ن
  { id: 'aw_bab',    text: 'بَاب',  correct: 'baab',    distractors: ['bab',    'beeb'],   meaning: 'door' },
  { id: 'aw_bint',   text: 'بِنْت',  correct: 'bint',   distractors: ['bant',   'bunt'],   meaning: 'girl / daughter' },
  { id: 'aw_thabit', text: 'ثَابِت', correct: 'thaabit', distractors: ['thoobit', 'theebit'], meaning: 'steady / fixed' },
  // Level 2 adds و ي ل م ه ة
  { id: 'aw_bayt',   text: 'بَيْت',  correct: 'bayt',   distractors: ['beet',   'boot'],   meaning: 'house' },
  { id: 'aw_layl',   text: 'لَيْل',  correct: 'layl',   distractors: ['leel',   'lool'],   meaning: 'night' },
  { id: 'aw_yawm',   text: 'يَوْم',  correct: 'yawm',   distractors: ['yoom',   'yeem'],   meaning: 'day' },
  { id: 'aw_nur',    text: 'نُور',   correct: 'noor',   distractors: ['naar',   'neer'],   meaning: 'light' },
  { id: 'aw_laban',  text: 'لَبَن',  correct: 'laban',  distractors: ['liban',  'luban'],  meaning: 'milk / yogurt' },
  { id: 'aw_mahina', text: 'مِهْنَة', correct: 'mihna',  distractors: ['mahna',  'muhna'],  meaning: 'profession' },
  // Original words (their levels follow from their letters)
  { id: 'aw_taj',    text: 'تَاج',  correct: 'taaj',    distractors: ['teej',   'tooj'],   meaning: 'crown' },
  { id: 'aw_habb',   text: 'حَبّ',  correct: 'Habb',   distractors: ['Hibb',  'Hubb'],  meaning: 'seed / grain' },
  { id: 'aw_jadd',   text: 'جَدّ',  correct: 'jadd',   distractors: ['jidd',  'judd'],  meaning: 'grandfather' },
  { id: 'aw_hadd',   text: 'حَدّ',  correct: 'Hadd',   distractors: ['Hidd',  'Hudd'],  meaning: 'limit / border' },
  { id: 'aw_taht',   text: 'تَحْت', correct: 'taHt',   distractors: ['tiHt',  'tuHt'],  meaning: 'under' },
  { id: 'aw_bahth',  text: 'بَحْث', correct: 'baHth',  distractors: ['biHth', 'buHth'], meaning: 'research / search' },
  { id: 'aw_hadith', text: 'حَادِث', correct: 'Haadith', distractors: ['Hoodith', 'Heedith'], meaning: 'accident / incident' },
  { id: 'aw_dars',   text: 'دَرْس',  correct: 'dars',  distractors: ['dirs',  'durs'],  meaning: 'lesson' },
  { id: 'aw_harb',   text: 'حَرْب',  correct: 'Harb',  distractors: ['Hirb',  'Hurb'],  meaning: 'war' },
  { id: 'aw_sirr',   text: 'سِرّ',   correct: 'sirr',  distractors: ['sarr',  'surr'],  meaning: 'secret' },
  { id: 'aw_jisr',   text: 'جِسْر',  correct: 'jisr',  distractors: ['jasr',  'jusr'],  meaning: 'bridge' },
  { id: 'aw_bard',   text: 'بَرْد',  correct: 'bard',  distractors: ['bird',  'burd'],  meaning: 'cold' },
  { id: 'aw_sabab',  text: 'سَبَب',  correct: 'sabab', distractors: ['sibab', 'subab'], meaning: 'reason / cause' },
  { id: 'aw_jadhr',  text: 'جَذْر',  correct: 'jadhr', distractors: ['jidhr', 'judhr'], meaning: 'root' },
  { id: 'aw_barad',  text: 'بَرَد',  correct: 'barad', distractors: ['birad', 'burad'], meaning: 'hail' },
];

/** { level: [words] }, each word in the level where its last letter is taught. */
export const ARABIC_LEVEL_WORDS = ARABIC_WORDS.reduce((byLevel, w) => {
  const level = getTextLevel(w.text);
  (byLevel[level] ||= []).push(w);
  return byLevel;
}, {});
