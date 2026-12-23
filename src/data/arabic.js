// Arabic alphabet data, in the same shape as fidel.js's generalized rows:
// { id, baseName, forms: [{ order, char, romanization }], note }.
//
// Here `order` means POSITION, not vowel: 1=Isolated, 2=Initial, 3=Medial,
// 4=Final — mirroring how fidel.js's labiovelar rows skip orders 1-2, six
// Arabic letters (ا د ذ ر ز و) don't connect to a following letter, so they
// only populate orders 1 and 4 (they have no distinct Initial/Medial shape).
// Presentation-form glyphs below were generated from Unicode's own character
// names (not typed by hand) to avoid subtle codepoint errors — see the
// session log for the verification method.
//
// Romanization (decided 2026-12-18, replacing DIN 31635): an Arabizi-style
// system Arabic speakers already know from texting, kept consistent:
// capitals for the heavy/emphatic letters (ح H, ص S, ض D, ط T, ظ Z), English
// pairs (ث th, ذ dh, خ kh, ش sh, غ gh), ج j, ق q, ع 3, ء ' (apostrophe), and
// doubled long vowels (aa, oo, ee). Never lowercase a romanization: H (ح)
// and h (ه) are different letters.
//
// Audio file path convention mirrors fidel.js: /audio/{id}_{order}.mp3

export const POSITION_FORMS = [
  { order: 1, label: 'Isolated', symbol: null, hint: 'standing alone, not connected to another letter' },
  { order: 2, label: 'Initial',  symbol: null, hint: 'starts a word, connects to the letter after it' },
  { order: 3, label: 'Medial',   symbol: null, hint: 'middle of a word, connected on both sides' },
  { order: 4, label: 'Final',    symbol: null, hint: 'ends a word, connects to the letter before it' },
];

export const FORMS_EXPLAINER = {
  title: 'How positional forms work',
  intro: "Arabic letters change shape depending on where they fall in a word. Six letters (ا د ذ ر ز و) don't connect to the letter that follows them, so they only have 2 forms instead of 4:",
};

// Shown once, before the first letter of the Level 1 lesson (LessonMode's
// FormsIntroStep), so a total beginner understands why one letter has
// several shapes before they see any of them. Example words only use Level 1
// letters, and every glyph is pulled from ARABIC_ROWS' own forms by
// [rowId, order] (1 isolated, 2 initial, 3 medial, 4 final) rather than
// typed separately, so the breakdown can't drift from the alphabet data.
export const FORMS_INTRO = {
  heading: 'How Arabic letters connect',
  // First card: reading/writing direction, the very first thing a beginner
  // needs. `word` is shown with its letters numbered in reading order.
  directionCard: {
    title: 'Right to left',
    text: 'Arabic is read and written from right to left: start at the right edge and move left. The same goes for whole lines and pages, so an Arabic book opens from what English readers would call the back.',
    word: 'باب',
    meaning: 'door',
  },
  shapesTitle: 'One letter, up to 4 shapes',
  shapesIntro: "The letters in a word join together. A letter's shape changes depending on whether it's joined to the letter before it, the letter after it, both, or neither.",
  shapesOutro: 'All four are the same letter, with the same sound. The isolated shape is the "dictionary" version you see in alphabet charts and when a letter stands alone. Inside words you\'ll mostly see the joined shapes.',
  partSub: 'base', // under each part of a word: the letter's base (isolated) shape
  startLabel: 'Meet the letters →',
  showcaseRowId: 'ba',
  words: [
    {
      text: 'ثبت',
      meaning: 'to stand firm',
      parts: [['tha', 2], ['ba', 3], ['ta', 4]],
      note: 'Every letter here joins the next one, so ث takes its initial shape, ب its medial shape, and ت its final shape.',
    },
    {
      title: "Letters that don't connect",
      text: 'باب',
      meaning: 'door',
      parts: [['ba', 2], ['alif', 4], ['ba', 1]],
      note: "The alif (ا) never connects to the letter after it. So the second ب has nothing to join onto, and it goes back to its isolated shape, even inside a word.",
      // Shown under the note: the whole non-connector group, so this reads as
      // a rule about six letters rather than a one-off fact about alif.
      group: {
        rowIds: ['alif', 'dal', 'dhal', 'ra', 'zay', 'waw'],
        text: "Six letters work like this: they join the letter before them but never the one after, so they only have 2 shapes and leave a small gap in the word. You've got alif (ا) now; the rest come in later levels.",
      },
    },
  ],
};

// Shown in the full-chart's "Extended" section (FullChart.jsx) — same role
// LABIOVELAR_INFO/ARCHAIC_INFO play for fidel.js's supplementary rows.
// No optional ("extended") Arabic letters since ؤ ئ became core in Level 6
// (2026-12-22), so FullChart has no Extended section to explain.
export const EXTENDED_INFO = null;

function forms(...pairs) {
  return pairs.map(([order, char, romanization]) => ({ order, char, romanization }));
}

// `dialectNotes` (added 2026-12-18): { egy|lev|gulf|magh: text } on letters a
// dialect pronounces differently (ج ق ث ذ ظ in Egyptian). Letter cards show
// the one for the learner's chosen dialect (src/utils/dialect.js). Text only.
// Egyptian first-pass checked by the user; needs a native reviewer.
export const ARABIC_ROWS = [
  {
    id: 'alif',
    baseName: 'ا',
    forms: forms([1, 'ا', 'aa'], [4, 'ﺎ', 'aa']),
    note: "💡 Alif (ا) only has 2 shapes: on its own, and joined to the letter before it. It never connects to the letter after it — a good first letter, since there's so little to learn.",
  },
  {
    id: 'ba',
    baseName: 'ب',
    forms: forms([1, 'ب', 'b'], [2, 'ﺑ', 'b'], [3, 'ﺒ', 'b'], [4, 'ﺐ', 'b']),
    note: '💡 ب, ت, ث share the exact same base shape — only the dots differ (1 below / 2 above / 3 above). Learn them as a family.',
  },
  {
    id: 'ta',
    baseName: 'ت',
    forms: forms([1, 'ت', 't'], [2, 'ﺗ', 't'], [3, 'ﺘ', 't'], [4, 'ﺖ', 't']),
  },
  {
    id: 'tha',
    dialectNotes: { egy: 'In Egyptian, ث is usually said "t" or "s": ثَلَاثَة is "talaata" (three).', lev: 'In Levantine, ث is usually said "t" or "s": ثَلَاثَة is "tlaate".' },
    baseName: 'ث',
    forms: forms([1, 'ث', 'th'], [2, 'ﺛ', 'th'], [3, 'ﺜ', 'th'], [4, 'ﺚ', 'th']),
    note: '💡 ث is romanized th: the "th" sound in "think".',
  },

  {
    id: 'jim',
    dialectNotes: { egy: 'In Egyptian, ج is said as a hard "g": جَمَل is "gamal" (camel), not "jamal".', lev: 'In Lebanon and Syria, ج is a soft "zh", like the s in "measure": جَمَل is "zhamal". In Jordan and Palestine it\'s "j".', gulf: 'In Kuwait, the UAE and Bahrain, ج is often said "y": دَجَاج (chicken) is "diyaay". Elsewhere in the Gulf it\'s "j".' },
    baseName: 'ج',
    forms: forms([1, 'ج', 'j'], [2, 'ﺟ', 'j'], [3, 'ﺠ', 'j'], [4, 'ﺞ', 'j']),
    note: '💡 ج, ح, خ share the same base hook shape — dot below / no dot / dot above. Another family to learn together.',
  },
  {
    id: 'ha2',
    baseName: 'ح',
    forms: forms([1, 'ح', 'H'], [2, 'ﺣ', 'H'], [3, 'ﺤ', 'H'], [4, 'ﺢ', 'H']),
    note: '💡 ح is romanized with a capital H: a breathy "h" from deep in the throat, distinct from ه (lowercase h).',
  },
  {
    id: 'kha',
    baseName: 'خ',
    forms: forms([1, 'خ', 'kh'], [2, 'ﺧ', 'kh'], [3, 'ﺨ', 'kh'], [4, 'ﺦ', 'kh']),
    note: '💡 خ is romanized kh: like the "ch" in Scottish "loch" or German "Bach".',
  },
  {
    id: 'dal',
    baseName: 'د',
    forms: forms([1, 'د', 'd'], [4, 'ﺪ', 'd']),
    note: "💡 د doesn't connect to the letter after it, so it only has 2 forms, not 4.",
  },

  {
    id: 'dhal',
    dialectNotes: { egy: 'In Egyptian, ذ is usually said "d" or "z": ذَهَب is "dahab" (gold).', lev: 'In Levantine, ذ is usually said "d" or "z": ذَهَب is "dahab".' },
    baseName: 'ذ',
    forms: forms([1, 'ذ', 'dh'], [4, 'ﺬ', 'dh']),
    note: '💡 ذ is romanized dh: the "th" in "this" (voiced, unlike ث). Same shape as د plus a dot.',
  },
  {
    id: 'ra',
    baseName: 'ر',
    forms: forms([1, 'ر', 'r'], [4, 'ﺮ', 'r']),
    note: "💡 ر doesn't connect to the letter after it either — only 2 forms.",
  },
  {
    id: 'zay',
    baseName: 'ز',
    forms: forms([1, 'ز', 'z'], [4, 'ﺰ', 'z']),
    note: '💡 ز is the same shape as ر plus a dot above.',
  },
  {
    id: 'sin',
    baseName: 'س',
    forms: forms([1, 'س', 's'], [2, 'ﺳ', 's'], [3, 'ﺴ', 's'], [4, 'ﺲ', 's']),
  },

  {
    id: 'shin',
    baseName: 'ش',
    forms: forms([1, 'ش', 'sh'], [2, 'ﺷ', 'sh'], [3, 'ﺸ', 'sh'], [4, 'ﺶ', 'sh']),
    note: '💡 ش is س with three dots above — the "sh" sound.',
  },
  {
    id: 'sad',
    baseName: 'ص',
    forms: forms([1, 'ص', 'S'], [2, 'ﺻ', 'S'], [3, 'ﺼ', 'S'], [4, 'ﺺ', 'S']),
    note: '💡 ص is romanized with a capital S: an emphatic, heavier "s" — the throat tenses while saying it. Capital letters mark the heavy letters.',
  },
  {
    id: 'dad',
    baseName: 'ض',
    forms: forms([1, 'ض', 'D'], [2, 'ﺿ', 'D'], [3, 'ﻀ', 'D'], [4, 'ﺾ', 'D']),
    note: '💡 ض is romanized with a capital D: an emphatic "d", the sound the language is sometimes nicknamed for ("the language of ض").',
  },
  {
    id: 'ta2',
    baseName: 'ط',
    forms: forms([1, 'ط', 'T'], [2, 'ﻃ', 'T'], [3, 'ﻄ', 'T'], [4, 'ﻂ', 'T']),
    note: '💡 ط is romanized with a capital T: an emphatic, heavier "t".',
  },

  {
    id: 'za',
    dialectNotes: { egy: 'In Egyptian, ظ is usually said as a heavy "z": ظَرْف is "Zarf" (envelope).', lev: 'In Levantine, ظ is usually said as a heavy "z".' },
    baseName: 'ظ',
    forms: forms([1, 'ظ', 'Z'], [2, 'ﻇ', 'Z'], [3, 'ﻈ', 'Z'], [4, 'ﻆ', 'Z']),
    note: '💡 ظ is romanized with a capital Z: an emphatic version of ذ.',
  },
  {
    id: 'ayn',
    baseName: 'ع',
    forms: forms([1, 'ع', '3'], [2, 'ﻋ', '3'], [3, 'ﻌ', '3'], [4, 'ﻊ', '3']),
    note: '💡 ع (ayn) is romanized 3, as in texting: a distinctive voiced throat sound with no English equivalent. One of the most recognizably "Arabic" sounds.',
  },
  {
    id: 'ghayn',
    baseName: 'غ',
    forms: forms([1, 'غ', 'gh'], [2, 'ﻏ', 'gh'], [3, 'ﻐ', 'gh'], [4, 'ﻎ', 'gh']),
    note: '💡 غ is ع with a dot added — a gravelly, French-"r"-like sound.',
  },
  {
    id: 'fa',
    baseName: 'ف',
    forms: forms([1, 'ف', 'f'], [2, 'ﻓ', 'f'], [3, 'ﻔ', 'f'], [4, 'ﻒ', 'f']),
  },

  {
    id: 'qaf',
    dialectNotes: { egy: 'In Egyptian, ق is usually said as a glottal stop, a catch in the throat (\'): قَلْب is "\'alb" (heart). In formal and religious words it stays "q".', lev: 'In Levantine, ق is usually a glottal stop (\') in the cities: قَلْب is "\'alb". In rural Palestine and Jordan it\'s often "k" or "g".', gulf: 'In Gulf Arabic, ق is usually a hard "g": قَهْوَة is "gahwa".' },
    baseName: 'ق',
    forms: forms([1, 'ق', 'q'], [2, 'ﻗ', 'q'], [3, 'ﻘ', 'q'], [4, 'ﻖ', 'q']),
    note: '💡 ق is a deep "k" made further back in the throat than ك — historically the same family as ف with a different dot count.',
  },
  {
    id: 'kaf',
    dialectNotes: { gulf: 'In Kuwait and parts of Saudi Arabia and the UAE, ك is sometimes said "ch" (as in "church"), mostly next to an "i" sound: كَلْب is "chalb".' },
    baseName: 'ك',
    forms: forms([1, 'ك', 'k'], [2, 'ﻛ', 'k'], [3, 'ﻜ', 'k'], [4, 'ﻚ', 'k']),
  },
  {
    id: 'lam',
    baseName: 'ل',
    forms: forms([1, 'ل', 'l'], [2, 'ﻟ', 'l'], [3, 'ﻠ', 'l'], [4, 'ﻞ', 'l']),
    // ل followed by ا is always written as one combined shape (a ligature).
    // Shown as a box on ل's Lesson and Learn cards (LigatureNote.jsx). Added
    // 2026-12-22: it's in السَّلَام, لَا and 10 phrases, and looks nothing like ل + ا.
    ligature: {
      title: 'ل + ا = لا',
      text: 'When ل is followed by alif, the two letters merge into one special shape, لا. It looks nothing like ل then ا, but it\'s still those two letters, read "laa". Joined to a letter before it, it looks like ـلا.',
      examples: [
        { id: 'lig_laa',       text: 'لَا',      rom: 'laa',       meaning: 'no' },
        { id: 'lig_thalaatha', text: 'ثَلَاثَة', rom: 'thalaatha', meaning: 'three' },
      ],
    },
  },
  {
    id: 'mim',
    baseName: 'م',
    forms: forms([1, 'م', 'm'], [2, 'ﻣ', 'm'], [3, 'ﻤ', 'm'], [4, 'ﻢ', 'm']),
  },

  {
    id: 'nun',
    baseName: 'ن',
    forms: forms([1, 'ن', 'n'], [2, 'ﻧ', 'n'], [3, 'ﻨ', 'n'], [4, 'ﻦ', 'n']),
  },
  {
    id: 'ha3',
    baseName: 'ه',
    forms: forms([1, 'ه', 'h'], [2, 'ﻫ', 'h'], [3, 'ﻬ', 'h'], [4, 'ﻪ', 'h']),
    note: '💡 ه changes shape more than most letters do — its medial form looks quite different from its isolated form.',
  },
  {
    // Not one of the traditional 28 letters (it's a form of ت), so alphabet
    // charts often skip it, but it ends most feminine nouns: مَدْرَسَة, قَهْوَة.
    id: 'taMarbuta',
    baseName: 'ة',
    wordFinalOnly: true,
    forms: forms([1, 'ة', 'a'], [4, 'ﺔ', 'a']),
    note: '💡 ة (taa marbuta) only comes at the end of a word. It looks like ه with the two dots of ت, and at the end of a phrase it\'s said as a plain "a": مَدْرَسَة (madrasa). When another word follows in the same phrase, it\'s said as "t".',
  },
  {
    id: 'waw',
    baseName: 'و',
    forms: forms([1, 'و', 'w'], [4, 'ﻮ', 'w']),
    note: "💡 و doesn't connect to the letter after it — only 2 forms. Also doubles as the long vowel oo in many words.",
  },
  {
    id: 'ya',
    baseName: 'ي',
    forms: forms([1, 'ي', 'y'], [2, 'ﻳ', 'y'], [3, 'ﻴ', 'y'], [4, 'ﻲ', 'y']),
    note: '💡 ي also doubles as the long vowel ee in many words.',
  },
  {
    // Like ة, not one of the traditional 28 letters: an alif sound written
    // with the shape of a dotless ي, only at the end of a word.
    id: 'alifMaqsura',
    baseName: 'ى',
    wordFinalOnly: true,
    forms: forms([1, 'ى', 'aa'], [4, 'ﻰ', 'aa']),
    note: '💡 ى (alif maqsura) only comes at the end of a word. It looks like ي without its dots but sounds like ا (a long "aa"): عَلَى (3alaa, "on").',
  },

  // ── Hamza seats ───────────────────────────────────────────────────────────
  // The hamza (glottal stop, ') is written on one of several "seats" depending
  // on the surrounding short vowels — the sound never changes, only the seat
  // does, so every row below romanizes as ' (apostrophe). Since 2026-12-18 the
  // common ones (ء أ إ آ) are core letters taught in Level 3: they're in a huge
  // number of everyday words (أَنَا, أَيْن, إِنْ شَاءَ اللَّه). ؤ and ئ were optional
  // ("extended", Level 7) until 2026-12-22; now core in Level 6: their seat rules
  // only matter for spelling, and phrases (عَائِلَة, الْجَزَائِر) already use ئ.
  {
    id: 'hamza',
    baseName: 'ء',
    forms: forms([1, 'ء', '\'']),
    note: '💡 ء (hamza on the line) never connects to neighboring letters and never changes shape, unlike the seated forms below.',
  },
  {
    id: 'alifHamzaAbove',
    baseName: 'أ',
    forms: forms([1, 'أ', '\''], [4, 'ﺄ', '\'']),
    note: '💡 أ is hamza seated on alif, written when the hamza is followed or preceded by "a" or "u" — most often at the start of a word, e.g. أَحمَد (aHmad).',
  },
  {
    id: 'alifHamzaBelow',
    baseName: 'إ',
    forms: forms([1, 'إ', '\''], [4, 'ﺈ', '\'']),
    note: '💡 إ is hamza seated below alif, written for a word-initial hamza followed by "i", e.g. إِسْم (ism, "name").',
  },
  {
    id: 'wawHamza',
    baseName: 'ؤ',
    forms: forms([1, 'ؤ', '\''], [4, 'ﺆ', '\'']),
    note: '💡 You met hamza (ء, a catch in the throat) in Level 3. Here it sits on و. It\'s still just the hamza sound: the و is only its seat. Mostly next to a "u" sound, e.g. سُؤَال (su\'aal, "question").',
  },
  {
    id: 'yaHamza',
    baseName: 'ئ',
    forms: forms([1, 'ئ', '\''], [2, 'ﺋ', '\''], [3, 'ﺌ', '\''], [4, 'ﺊ', '\'']),
    note: '💡 You met hamza (ء) in Level 3. Here it sits on a ي without its dots, and is read as the hamza sound, not "y". Mostly next to an "i" sound, e.g. عَائِلَة (3aa\'ila, "family"). Unlike the other seats, it joins on both sides, so it has all 4 shapes.',
  },
  {
    id: 'alifMaddah',
    baseName: 'آ',
    forms: forms([1, 'آ', '\'aa'], [4, 'ﺂ', '\'aa']),
    note: '💡 آ (alif maddah) is a hamza immediately followed by a long aa: writing أا would double the alif, so they merge into one letter with the ~ mark instead, e.g. قُرْآن (qur\'aan, "Quran").',
  },
];

// ─── Diacritics (short vowels / harakat) ──────────────────────────────────────
// Reference content, not part of the row/level quiz flow: normal printed
// Arabic (newspapers, signs, most books) omits these entirely — a fluent
// reader infers short vowels from context, the same way this content is
// meant to be used (mirrors PUNCTUATION's role in fidel.js: real-reading
// reference material, not a mastery-gated curriculum item).
export const DIACRITICS = [
  { char: 'َ', name: 'Fatha', description: 'Short "a" vowel, written above the letter.', example: 'بَ = ba' },
  { char: 'ُ', name: 'Damma', description: 'Short "u" vowel, written above the letter.', example: 'بُ = bu' },
  { char: 'ِ', name: 'Kasra', description: 'Short "i" vowel, written below the letter.', example: 'بِ = bi' },
  { char: 'ْ', name: 'Sukun', description: 'Marks the absence of any vowel: the consonant is pronounced bare, with no vowel after it.', example: 'بْ = b' },
  { char: 'ّ', name: 'Shadda', description: "Doubles (geminates) the consonant it sits on; a vowel mark is often stacked above/below it.", example: 'دَرَّسَ = darrasa ("he taught"): the ر is doubled' },
  { char: 'ً', name: 'Fathatan (tanween)', description: 'Indefinite "-an" ending, usually written on a final alif. Marks an accusative indefinite noun.', example: 'كِتَابًا = kitaaban ("a book")' },
  { char: 'ٌ', name: 'Dammatan (tanween)', description: 'Indefinite "-un" ending. Marks a nominative indefinite noun.', example: 'كِتَابٌ = kitaabun ("a book")' },
  { char: 'ٍ', name: 'Kasratan (tanween)', description: 'Indefinite "-in" ending. Marks a genitive indefinite noun.', example: 'كِتَابٍ = kitaabin ("a book")' },
];

// ─── Vowel lessons ────────────────────────────────────────────────────────────
// Short vowels are taught as real, quizzed content in mini-lessons that sit
// between levels (see STATE.md, "Short vowels", decided 2026-12-18). Each
// entry here renders as its own card on the Dashboard right after level
// `afterLevel`, unlocks together with level `afterLevel + 1`, and drills
// syllables built only from letters the learner already has.
//
// Three lessons (2026-12-22): short vowels after Level 1; long vowels, ay/aw,
// sukun and a tanween note after Level 2; shadda and "al-" (sun/moon letters,
// the silent a) after Level 4.
export const SHORT_VOWELS = [
  { id: 'a', mark: 'َ', name: 'Fatha', sound: 'a', where: 'a small slash above the letter', hint: 'a short "a" sound, like the "u" in "but"' },
  { id: 'u', mark: 'ُ', name: 'Damma', sound: 'u', where: 'a small curl (like a tiny و) above the letter', hint: 'a short "u" sound, like the "oo" in "book"' },
  { id: 'i', mark: 'ِ', name: 'Kasra', sound: 'i', where: 'a small slash below the letter', hint: 'a short "i" sound, like the "i" in "bit"' },
];

// Long aa = fatha + alif (بَا). Long oo/ee use و/ي, which aren't taught until
// Level 2, so the first lesson only contrasts short a vs long aa; the second
// lesson covers oo/ee.
const LONG_A = { id: 'aa', sound: 'aa' };

// One quiz item (or teaching example) in a between-level lesson. Shaped like a
// char object so the normal per-char progress (recordAnswer) and audio
// (playCharAudio: /audio/{rowId}_{order}.mp3) work unchanged. `group` items are
// the answer choices for each other; `choices` overrides that with a fixed set.
const lessonItem = (prefix, group, key, text, romanization, extra = {}) => ({
  id: `${prefix}_${group}_${key}`,
  char: text,
  romanization,
  rowId: `${prefix}_${group}`,
  order: key,
  letterRowId: `${prefix}_${group}`,
  language: 'arabic',
  audioText: text,
  ...extra,
});

// Lesson 2 (after Level 2, when و and ي are taught): long oo/ee, the
// diphthongs ay/aw, and sukun. Each group is one consonant with four
// readings, so the question is always about the marks, not the letter.
const LONG_VOWEL_ITEMS = [
  ...[['ba', 'ب', 'b'], ['ta', 'ت', 't'], ['nun', 'ن', 'n']].flatMap(([id, l, c]) => [
    lessonItem('lv', id, 'oo', `${l}ُو`, `${c}oo`),
    lessonItem('lv', id, 'ee', `${l}ِي`, `${c}ee`),
    lessonItem('lv', id, 'ay', `${l}َيْ`, `${c}ay`),
    lessonItem('lv', id, 'aw', `${l}َوْ`, `${c}aw`),
  ]),
  ...[['bn', 'ب', 'b'], ['mn', 'م', 'm']].flatMap(([id, l, c]) => [
    lessonItem('sk', id, 'a',  `${l}َنْ`,  `${c}an`),
    lessonItem('sk', id, 'i',  `${l}ِنْ`,  `${c}in`),
    lessonItem('sk', id, 'u',  `${l}ُنْ`,  `${c}un`),
    lessonItem('sk', id, 'aa', `${l}َانْ`, `${c}aan`),
  ]),
];

// Lesson 3 (after Level 4): shadda, then "al-" with sun and moon letters.
// Real words using only letters known by Level 4. Each has two choices: the
// right reading and the classic mistake (ignoring the shadda; saying the ل of
// a sun letter, or doubling after a moon letter).
const word = (prefix, key, text, right, wrong, meaning) =>
  lessonItem(prefix, 'w', key, text, right, { choices: [right, wrong], meaning });
const SHADDA_AL_ITEMS = [
  word('sh', 'hammaam',  'حَمَّام',  'Hammaam',  'Hamaam',  'bathroom'),
  word('sh', 'muhammad', 'مُحَمَّد', 'muHammad', 'muHamad', 'Muhammad'),
  word('sh', 'jadda',    'جَدَّة',   'jadda',    'jada',    'grandmother'),
  word('sh', 'umm',      'أُمّ',     'umm',      'um',      'mother'),
  word('sh', 'ruzz',     'رُزّ',     'ruzz',     'ruz',     'rice'),
  word('sh', 'dukkaan',  'دُكَّان',  'dukkaan',  'dukaan',  'shop'),
  word('al', 'rajul',  'الرَّجُل',  'ar-rajul',   'al-rajul',   'the man'),
  word('al', 'noor',   'النُّور',   'an-noor',    'al-noor',    'the light'),
  word('al', 'dhahab', 'الذَّهَب',  'adh-dhahab', 'al-dhahab',  'the gold'),
  word('al', 'zayt',   'الزَّيْت',  'az-zayt',    'al-zayt',    'the oil'),
  word('al', 'daar',   'الدَّار',   'ad-daar',    'al-daar',    'the house'),
  word('al', 'baab',   'الْبَاب',   'al-baab',    'ab-baab',    'the door'),
  word('al', 'kitaab', 'الْكِتَاب', 'al-kitaab',  'ak-kitaab',  'the book'),
  word('al', 'bayt',   'الْبَيْت',  'al-bayt',    'ab-bayt',    'the house'),
  word('al', 'jamal',  'الْجَمَل',  'al-jamal',   'aj-jamal',   'the camel'),
  word('al', 'walad',  'الْوَلَد',  'al-walad',   'aw-walad',   'the boy'),
];

// Teaching examples (not quizzed). Same shape, so they get audio too.
const ex = (key, text, romanization, meaning) => lessonItem('ex', 'w', key, text, romanization, { meaning });

export const VOWEL_LESSONS = [
  {
    id: 'short-vowels',
    afterLevel: 1,
    title: 'Short vowels',
    subtitle: 'fatha · damma · kasra',
    letterRowIds: ['ba', 'ta', 'tha'], // Level 1 minus alif, which doesn't carry these marks
  },
  {
    id: 'long-vowels',
    afterLevel: 2,
    title: 'Long vowels & sukun',
    subtitle: 'oo · ee · ay · aw · sukun',
    unit: 'syllables',
    // Home-card preview: [Arabic, reading], shown right to left
    samples: [['بُو', 'boo'], ['بِي', 'bee'], ['بَيْ', 'bay'], ['بَوْ', 'baw']],
    quizTitle: 'Read the syllable',
    items: LONG_VOWEL_ITEMS,
    cards: [
      {
        title: 'Long oo and ee',
        compare: [LONG_VOWEL_ITEMS[0], LONG_VOWEL_ITEMS[1]],
        text: 'Long oo and ee work like long aa: a short vowel mark plus a letter that stretches it. Damma + و is a long "oo" (like "food"). Kasra + ي is a long "ee" (like "see"). Hold them about twice as long as the short vowel.',
        examples: [ex('noor', 'نُور', 'noor', 'light'), ex('teen', 'تِين', 'teen', 'figs')],
      },
      {
        title: 'ay and aw',
        compare: [LONG_VOWEL_ITEMS[1], LONG_VOWEL_ITEMS[2]],
        text: 'So ي isn\'t always "ee", and و isn\'t always "oo". Look at the mark before them. After a fatha, they make a gliding sound: fatha + ي is "ay" (like "eye"), and fatha + و is "aw" (like "how").',
        examples: [ex('bayt', 'بَيْت', 'bayt', 'house'), ex('yawm', 'يَوْم', 'yawm', 'day'), ex('lawn', 'لَوْن', 'lawn', 'colour')],
        note: 'Many dialects turn these into long vowels: in Egyptian, bayt is "beet" and yawm is "yoom".',
      },
      {
        title: 'Sukun: no vowel',
        mark: 'ْ',
        text: 'The small circle above a letter is a sukun. It means the letter has no vowel after it: it just closes the syllable. You\'ve already seen it on the ي of بَيْت.',
        examples: [ex('min', 'مِنْ', 'min', 'from'), ex('bint', 'بِنْت', 'bint', 'girl')],
        note: 'Like the other marks, sukun is usually left out in everyday writing.',
      },
      {
        title: 'Tanween: an extra n',
        text: 'A doubled vowel mark at the end of a word adds an "n": ـً is "-an", ـٌ is "-un", ـٍ is "-in". The -an version is usually written with an extra alif, which isn\'t pronounced as a long aa. You\'ll mostly see it in set expressions like مَرْحَبًا (marHaban, hello) and شُكْرًا (shukran, thank you).',
        examples: [ex('ban', 'بًا', 'ban', ''), ex('bun', 'بٌ', 'bun', ''), ex('bin', 'بٍ', 'bin', '')],
        note: 'In formal Arabic, tanween also shows up as grammatical endings. This app leaves those out, like most spoken Arabic does.',
      },
    ],
  },
  {
    id: 'shadda-al',
    afterLevel: 4,
    title: 'Shadda & "al-"',
    subtitle: 'doubled letters · sun & moon letters',
    unit: 'words',
    samples: [['بّ', 'bb'], ['ال', 'al-']],
    quizTitle: 'Read the word',
    items: SHADDA_AL_ITEMS,
    cards: [
      {
        title: 'Shadda: a doubled letter',
        mark: 'ّ',
        compare: [ex('hamaam', 'حَمَام', 'Hamaam', 'pigeons'), SHADDA_AL_ITEMS[0]],
        text: 'The small "w" shape above a letter is a shadda. It doubles the letter: hold it for an extra beat. It can change the meaning: حَمَام (Hamaam) is pigeons, حَمَّام (Hammaam) is a bathroom. The vowel mark goes with it, usually just above it (or below, for kasra).',
        examples: [SHADDA_AL_ITEMS[1], SHADDA_AL_ITEMS[4]],
      },
      {
        title: '"al-": the',
        text: '"The" in Arabic is ال (al-), written joined to the front of the word. With most letters you hear it clearly: الْبَاب is "al-baab". These are called moon letters, after الْقَمَر (al-qamar, the moon).',
        examples: [SHADDA_AL_ITEMS[11], SHADDA_AL_ITEMS[12], SHADDA_AL_ITEMS[14]],
      },
      {
        title: 'Sun letters',
        text: 'With 14 letters, the ل of "al-" goes silent and the next letter doubles instead, which is why it has a shadda: الرَّجُل is "ar-rajul", not "al-rajul". These are sun letters, after الشَّمْس (ash-shams, the sun). It\'s also why السَّلَام is "as-salaam".',
        examples: [SHADDA_AL_ITEMS[6], SHADDA_AL_ITEMS[7], SHADDA_AL_ITEMS[8]],
        letters: 'ت ث د ذ ر ز س ش ص ض ط ظ ل ن',
        note: 'Sun letters are the ones you make with the tip of your tongue near your teeth. You don\'t need to memorize the list: the shadda after ال tells you.',
      },
      {
        title: 'The silent a',
        text: 'The "a" of "al-" drops when a vowel comes right before it: فِي الْبَيْت (in the house) is "fi l-bayt". A few other words that start with ا do the same, like اِسْم (name): بِسْمِ اللَّه is "bismillaah".',
        examples: [ex('filbayt', 'فِي الْبَيْت', 'fi l-bayt', 'in the house')],
      },
    ],
  },
];

// Every item a lesson drills. Short vowels: each letter × (a, u, i, aa), ids
// prefixed `sv_`. Later lessons list theirs in `items` (prefixes lv_, sk_, sh_,
// al_). The prefixes keep them out of alphabet stats, which only look at ids
// from getAllChars().
export function getVowelLessonSyllables(lesson) {
  if (lesson.items) return lesson.items;
  return lesson.letterRowIds.flatMap(rowId => {
    const row = getRowById(rowId);
    const consonant = row.forms[0].romanization;
    const make = (v, text) => ({
      id: `sv_${rowId}_${v.id}`,
      char: text,
      romanization: consonant + v.sound,
      rowId: `sv_${rowId}`,
      order: v.id,
      letterRowId: rowId,
      vowelId: v.id,
      language: 'arabic',
      audioText: text,
    });
    return [
      ...SHORT_VOWELS.map(v => make(v, row.baseName + v.mark)),
      make(LONG_A, row.baseName + SHORT_VOWELS[0].mark + 'ا'),
    ];
  });
}

/** Every teaching example in the lessons (for audio generation). */
export function getLessonExamples() {
  const all = VOWEL_LESSONS.flatMap(l => (l.cards || []).flatMap(c => [...(c.compare || []), ...(c.examples || [])]));
  const lig = ARABIC_ROWS.flatMap(r => r.ligature?.examples || []).map(e => lessonItem('lig', 'w', e.id.replace(/^lig_/, ''), e.text, e.rom));
  return [...new Map([...all, ...lig].map(i => [i.id, i])).values()];
}

// ─── Break it apart (connected reading) ───────────────────────────────────────
// Lesson step for Arabic only (LessonMode's BreakApartStep): show a joined,
// unvowelled word and the learner taps its letters in order. This trains the
// Arabic-specific skill of recognizing a letter's joined shape inside a word.
// It needs no vowels, so it works from Level 1 (before Short vowels).
//
// Words per level use only letters taught up to that level. Levels without
// an entry here fall back to that level's word-drill words (arabicLevelWords.js)
// with the vowel marks stripped. Unvowelled, so verbs are fine here even
// though their pronunciation isn't shown. NEEDS NATIVE-SPEAKER REVIEW.
export const BREAK_APART_WORDS = {
  1: [
    { id: 'bk_bab',    text: 'باب',  meaning: 'door' },
    { id: 'bk_thabit', text: 'ثابت', meaning: 'steady, fixed' },
    { id: 'bk_thabat', text: 'ثبت',  meaning: 'he stood firm' },
    { id: 'bk_tab',    text: 'تاب',  meaning: 'he repented' },
    { id: 'bk_bat',    text: 'بات',  meaning: 'he spent the night' },
    { id: 'bk_bath',   text: 'بث',   meaning: 'broadcast' },
    { id: 'bk_bint',   text: 'بنت',  meaning: 'girl' },
  ],
};

const HARAKAT_RE = /[ً-ْٰ]/g;

/** Text to give a speech voice, so it reads the word the way it's written.
 *  A word whose last letter carries no vowel mark (نَبَات) is said without a
 *  case ending, but voices add a formal one ("nabaatun") unless told not to.
 *  Putting a sukun (ْ, "no vowel") on that last letter tells them. Only for
 *  audio: the text on screen is never changed. Words already ending in a mark
 *  (شُكْرًا, بَ) and ones ending in a long-vowel alif (ا ى) are left alone. */
export function pausalForm(text) {
  const SUKUN = '\u0652';
  return text.split(/(\s+)/).map(word => {
    // last letter, then an optional shadda (doubling, not a vowel), then
    // anything that isn't a letter or mark (punctuation like "...")
    const m = word.match(/^(.*?)([\u0621-\u064A])(\u0651?)([^\u0621-\u0652]*)$/s);
    if (!m) return word;            // no Arabic letter at the end, or a vowel mark already
    const [, head, last, shadda, tail] = m;
    if (last === 'ا' || last === 'ى') return word;
    return head + last + shadda + SUKUN + tail;
  }).join('');
}

/** Split an Arabic word into its letters, in reading order, each with the
 *  joined shape it takes in this word. Vowel marks are dropped. A letter
 *  joins the previous one if that one connects forward (has an initial
 *  form), and joins the next one if it connects forward itself and isn't
 *  the last letter. Returns null if any character isn't a taught letter. */
export function splitWord(text) {
  const chars = [...text.replace(HARAKAT_RE, '')];
  const rows = chars.map(ch => ARABIC_ROWS.find(r => r.baseName === ch));
  if (rows.some(r => !r)) return null;
  const connectsForward = row => row.forms.some(f => f.order === 2);
  return rows.map((row, i) => {
    const joinsPrev = i > 0 && connectsForward(rows[i - 1]);
    const joinsNext = i < rows.length - 1 && connectsForward(row);
    // Which positional form this is: 1 isolated, 2 initial, 3 medial, 4 final.
    // charId matches getAllChars() ids, so a letter found in a word can count
    // toward mastering that exact shape.
    const order = joinsPrev ? (joinsNext ? 3 : 4) : (joinsNext ? 2 : 1);
    const form = row.forms.find(f => f.order === order);
    return {
      rowId: row.id, letter: row.baseName, joinsPrev, joinsNext,
      order, charId: `${row.id}_${order}`, formChar: form?.char, romanization: form?.romanization,
    };
  });
}

// ─── Levels ───────────────────────────────────────────────────────────────────
// Order (decided 2026-12-18, adjusted the same day): the sequence of the Alif
// Baa textbook (3rd ed., the standard US university first-year book), which is
// alphabet order with the long vowels brought forward, changed so the most
// common letters come early:
//   1  ا ب ت ث ن        Alif Baa unit 2 + ن (same "tooth" shape as ب ت ث)
//   2  و ي ل م ه ة      unit 3's long vowels + the most common letters; ة with ه
//   3  ج ح خ  ء أ إ آ   unit 3 + the common hamza letters
//   4  د ذ ر ز ك        unit 4 + ك (moved up: it's also the "your" ending,
//                       so 13 phrases like شُكْرًا, عَلَيْكُم waited on it)
//   5  س ش ع غ          unit 5's س ش + unit 6's ع غ
//   6  ف ق ى            unit 7's ف ق look-alike pair, + ى
//   7  ط ظ ص ض  (ؤ ئ)   the "heavy" letters together; ؤ ئ optional extras
// Later adjustments the same day spread the phrases out: hamza to Level 3 and
// ع غ swapped with ص ض (hamza and ع alone were holding back 39 phrases), then
// ك from Level 6 to 4. New phrases per level went from 0/7/4/16/17/27/53 to
// about 0/4/11/21/29/20/14 (for the 99-phrase set).
// Look-alike families still stay together. Word lists, phrases and
// Break-it-apart words compute their level from their letters (getTextLevel),
// so changing this order never needs them re-tagged.
export const LEVELS = [
  { level: 1, rowIds: ['alif', 'ba', 'ta', 'tha', 'nun'] },
  { level: 2, rowIds: ['waw', 'ya', 'lam', 'mim', 'ha3', 'taMarbuta'] },
  { level: 3, rowIds: ['jim', 'ha2', 'kha', 'hamza', 'alifHamzaAbove', 'alifHamzaBelow', 'alifMaddah'] },
  { level: 4, rowIds: ['dal', 'dhal', 'ra', 'zay', 'kaf'] },
  { level: 5, rowIds: ['sin', 'shin', 'ayn', 'ghayn'] },
  { level: 6, rowIds: ['fa', 'qaf', 'alifMaqsura', 'wawHamza', 'yaHamza'] },
  { level: 7, rowIds: ['ta2', 'za', 'sad', 'dad'] },
];

// ─── Helpers (mirrors fidel.js exactly) ───────────────────────────────────────

// The actual pronunciation text for a row's audio — every positional form of
// one letter sounds identical (only the shape changes), and a bare consonant
// alone isn't really pronounceable, so this adds a short fatha vowel to make
// it audible (e.g. ب → بَ, "ba"). ا and آ already represent a self-contained
// long-aa value on their own and need no added vowel. Used both by the audio
// generation script (scripts/find-missing-audio.js) and as the client's
// browser-speech fallback text (src/utils/audio.js) when the recorded MP3
// isn't available, so both paths say the same thing.
const FATHA = 'َ';
export function getAudioText(row) {
  // These already carry their own vowel sound (alif and ى are a long aa, ة is
  // said as "a"), so nothing is added
  if (['alif', 'alifMaddah', 'alifMaqsura', 'taMarbuta'].includes(row.id)) return row.baseName;
  return row.baseName + FATHA;
}

// A "non-connector" joins the letter before it but never the one after:
// ا د ذ ر ز و, plus the hamza seats built on ا/و (أ إ آ ؤ). Derived from the
// data rather than listed, so it can't disagree with the forms actually
// taught: such rows have a final form but no initial form. Standalone ء
// (no final form either) never joins anything, so it isn't tagged.
export function isNonConnector(row) {
  // ة and ى also have no initial form, but only because they only ever end a
  // word; they get their own "end of a word" tag instead.
  if (row.wordFinalOnly) return false;
  const orders = row.forms.map(f => f.order);
  return orders.includes(4) && !orders.includes(2);
}

export function getAllChars(includeExtended = true) {
  return ARABIC_ROWS.flatMap(row => {
    if (!includeExtended && row.extended) return [];
    const audioText = getAudioText(row);
    return row.forms.map(form => ({
      id: `${row.id}_${form.order}`,
      char: form.char,
      romanization: form.romanization,
      order: form.order,
      rowId: row.id,
      rowBaseName: row.baseName,
      note: row.note || null,
      labiovelar: false,
      archaic: false,
      language: 'arabic',
      audioText,
    }));
  });
}

/** All characters belonging to the given level number.
 *  Pass includeExtended=true to include hamza-seat rows. */
export function getLevelChars(levelNum, includeExtended = false) {
  const lvl = LEVELS.find(l => l.level === levelNum);
  if (!lvl) return [];
  const all = getAllChars(includeExtended);
  return all.filter(c => lvl.rowIds.includes(c.rowId));
}

export function getRowChars(rowId) {
  return getAllChars().filter(c => c.rowId === rowId);
}

export function getRowById(rowId) {
  return ARABIC_ROWS.find(r => r.id === rowId) || null;
}

export function getLevelForRow(rowId) {
  const lvl = LEVELS.find(l => l.rowIds.includes(rowId));
  return lvl ? lvl.level : null;
}

/** The level at which every letter in `text` has been taught (vowel marks
 *  and spaces ignored). Anything not in the alphabet data counts as the last
 *  level, so it never unlocks early by mistake. */
export function getTextLevel(text) {
  const last = LEVELS[LEVELS.length - 1].level;
  let level = 1;
  for (const ch of text.replace(HARAKAT_RE, '').replace(/[\s\u0640….?!،؟]/g, '')) {
    const id = ARABIC_ROWS.find(r => r.baseName === ch)?.id;
    level = Math.max(level, (id && getLevelForRow(id)) || last);
  }
  return level;
}

/** All rows for a given level number.
 *  Pass includeExtended=true to include hamza-seat rows. */
export function getLevelRows(levelNum, includeExtended = false) {
  const lvl = LEVELS.find(l => l.level === levelNum);
  if (!lvl) return [];
  return ARABIC_ROWS.filter(r => {
    if (!lvl.rowIds.includes(r.id)) return false;
    if (!includeExtended && r.extended) return false;
    return true;
  });
}
