// ─── Vowel Orders ────────────────────────────────────────────────────────────
// The 7 orders that every Fidel row follows. `order` is the semantic form
// number (1-7) each row's `forms[]` entries reference — not an array index,
// since labiovelar rows only populate orders 3-7 (see FIDEL_ROWS below).
export const VOWEL_ORDERS = [
  { order: 1, label: '1st',  symbol: 'ä',  hint: 'a-ish (like "u" in "up")' },
  { order: 2, label: '2nd',  symbol: 'u',  hint: 'oo (like "oo" in "food")' },
  { order: 3, label: '3rd',  symbol: 'i',  hint: 'ee (like "ee" in "feet")' },
  { order: 4, label: '4th',  symbol: 'a',  hint: 'ah (like "a" in "father")' },
  { order: 5, label: '5th',  symbol: 'e',  hint: 'ay (like "ay" in "say")' },
  { order: 6, label: '6th',  symbol: 'ə',  hint: 'uh / consonant alone (like "a" in "about")' },
  { order: 7, label: '7th',  symbol: 'o',  hint: 'oh (like "o" in "go")' },
];

// Content for the "how do the multiple forms work" explainer box — kept
// alongside VOWEL_ORDERS since it's Ge'ez-specific framing (a different
// script's forms mean something structurally different, see arabic.js).
export const FORMS_EXPLAINER = {
  title: 'How the 7 orders work',
  intro: 'Every Fidel row shows the same consonant paired with each of 7 vowels, in this order:',
};

// Shown once, before the first character of the Level 1 lesson (LessonMode's
// FormsIntroStep) — same component and shape as arabic.js's FORMS_INTRO.
// Example words only use Level 1 rows, and glyphs are pulled from FIDEL_ROWS
// by [rowId, order] rather than retyped.
export const FORMS_INTRO = {
  heading: 'How Fidel works',
  shapesTitle: 'One consonant, 7 vowel forms',
  shapesIntro: 'Each Fidel character is a whole syllable: a consonant plus a vowel. Every consonant comes in 7 forms, one per vowel, always in the same order.',
  shapesOutro: 'The base shape stays the same. A small change, like a stroke, a ring, or a shortened leg, tells you which vowel to say. Learn the 7 patterns once and every new row mostly follows them.',
  partSub: 'romanization', // under each part of a word: its sound
  labelSuffix: ' order',
  startLabel: 'Meet the letters →',
  showcaseRowId: 'le',
  words: [
    {
      text: 'ሎሚ',
      reading: 'lomi',
      meaning: 'lemon',
      parts: [['le', 7], ['me', 3]],
      note: 'Read one character at a time. ሎ is the 7th order of ለ (lo), and ሚ is the 3rd order of መ (mi). Together: lomi.',
    },
    {
      text: 'ላም',
      reading: 'lam',
      meaning: 'cow',
      parts: [['le', 4], ['me', 6]],
      note: 'The 6th order is either a short "ə" or the consonant on its own. At the end of a word it\'s usually bare, which is how a syllable ends: ላ (la) + ም (m) = lam.',
    },
  ],
};

// ─── Fidel Rows ───────────────────────────────────────────────────────────────
// Each row has:
//   id      unique slug used in progress keys and audio file names
//   baseName the 1st-order character (the "root" of the row)
//   forms   array of { order, char, romanization } — one entry per existing
//           vowel-order form. Full rows have all 7 (order 1-7); labiovelar
//           rows only populate orders 3-7 (orders 1-2 don't exist for them).
//   note    optional cultural/linguistic note shown in Learn mode
//
// Audio file path convention: /audio/{id}_{order}.mp3
//   e.g.  ሀ → /audio/ha_1.mp3   ሁ → /audio/ha_2.mp3   ... ሆ → /audio/ha_7.mp3

function forms(...pairs) {
  return pairs.map(([order, char, romanization]) => ({ order, char, romanization }));
}

export const FIDEL_ROWS = [
  // ── Level 1 ──────────────────────────────────────────────────────────────
  {
    id: 'ha',
    baseName: 'ሀ',
    forms: forms([1, 'ሀ', 'hä'], [2, 'ሁ', 'hu'], [3, 'ሂ', 'hi'], [4, 'ሃ', 'ha'], [5, 'ሄ', 'he'], [6, 'ህ', 'h'], [7, 'ሆ', 'ho']),
    note: '💡 ሀ (1st order) is romanized hä. In modern Amharic, ሀ, ሐ (ḥ), and ኀ (ḫ) all sound the same, but spelling still matters for writing!',
  },
  {
    id: 'le',
    baseName: 'ለ',
    forms: forms([1, 'ለ', 'lä'], [2, 'ሉ', 'lu'], [3, 'ሊ', 'li'], [4, 'ላ', 'la'], [5, 'ሌ', 'le'], [6, 'ል', 'l'], [7, 'ሎ', 'lo']),
  },
  {
    id: 'he',
    baseName: 'ሐ',
    forms: forms([1, 'ሐ', 'ḥä'], [2, 'ሑ', 'ḥu'], [3, 'ሒ', 'ḥi'], [4, 'ሓ', 'ḥa'], [5, 'ሔ', 'ḥe'], [6, 'ሕ', 'ḥ'], [7, 'ሖ', 'ḥo']),
    note: '💡 ሐ is romanized ḥ (h with dot below): historically a deep pharyngeal "H". In modern spoken Amharic it sounds exactly like ሀ (h).',
  },
  {
    id: 'me',
    baseName: 'መ',
    forms: forms([1, 'መ', 'mä'], [2, 'ሙ', 'mu'], [3, 'ሚ', 'mi'], [4, 'ማ', 'ma'], [5, 'ሜ', 'me'], [6, 'ም', 'm'], [7, 'ሞ', 'mo']),
  },
  {
    id: 'se_old',
    baseName: 'ሠ',
    forms: forms([1, 'ሠ', 'śä'], [2, 'ሡ', 'śu'], [3, 'ሢ', 'śi'], [4, 'ሣ', 'śa'], [5, 'ሤ', 'śe'], [6, 'ሥ', 'ś'], [7, 'ሦ', 'śo']),
    note: '💡 ሠ is romanized ś: an older Ge\'ez "S". It now sounds exactly like ሰ (s) in modern Amharic. Still seen in traditional texts and names.',
  },

  // ── Level 2 ──────────────────────────────────────────────────────────────
  {
    id: 're',
    baseName: 'ረ',
    forms: forms([1, 'ረ', 'rä'], [2, 'ሩ', 'ru'], [3, 'ሪ', 'ri'], [4, 'ራ', 'ra'], [5, 'ሬ', 're'], [6, 'ር', 'r'], [7, 'ሮ', 'ro']),
  },
  {
    id: 'se',
    baseName: 'ሰ',
    forms: forms([1, 'ሰ', 'sä'], [2, 'ሱ', 'su'], [3, 'ሲ', 'si'], [4, 'ሳ', 'sa'], [5, 'ሴ', 'se'], [6, 'ስ', 's'], [7, 'ሶ', 'so']),
    note: '💡 ሰ and ሠ (ś) are pronounced the same in modern Amharic. ሰ is the modern standard form.',
  },
  {
    id: 'she',
    baseName: 'ሸ',
    forms: forms([1, 'ሸ', 'šä'], [2, 'ሹ', 'šu'], [3, 'ሺ', 'ši'], [4, 'ሻ', 'ša'], [5, 'ሼ', 'še'], [6, 'ሽ', 'š'], [7, 'ሾ', 'šo']),
    note: '💡 ሸ is romanized š: the "sh" sound, as in "show".',
  },
  {
    id: 'qe',
    baseName: 'ቀ',
    forms: forms([1, 'ቀ', 'qä'], [2, 'ቁ', 'qu'], [3, 'ቂ', 'qi'], [4, 'ቃ', 'qa'], [5, 'ቄ', 'qe'], [6, 'ቅ', 'q'], [7, 'ቆ', 'qo']),
    note: '💡 Q in Amharic is a "uvular K": a deeper K sound made at the back of the throat, further back than a normal K.',
  },
  {
    id: 'be',
    baseName: 'በ',
    forms: forms([1, 'በ', 'bä'], [2, 'ቡ', 'bu'], [3, 'ቢ', 'bi'], [4, 'ባ', 'ba'], [5, 'ቤ', 'be'], [6, 'ብ', 'b'], [7, 'ቦ', 'bo']),
  },

  // ── Level 3 ──────────────────────────────────────────────────────────────
  {
    id: 've',
    baseName: 'ቨ',
    forms: forms([1, 'ቨ', 'vä'], [2, 'ቩ', 'vu'], [3, 'ቪ', 'vi'], [4, 'ቫ', 'va'], [5, 'ቬ', 've'], [6, 'ቭ', 'v'], [7, 'ቮ', 'vo']),
    note: '💡 V is mainly used in borrowed words (from English, Italian, etc.). Some Amharic speakers pronounce it as B.',
  },
  {
    id: 'te',
    baseName: 'ተ',
    forms: forms([1, 'ተ', 'tä'], [2, 'ቱ', 'tu'], [3, 'ቲ', 'ti'], [4, 'ታ', 'ta'], [5, 'ቴ', 'te'], [6, 'ት', 't'], [7, 'ቶ', 'to']),
  },
  {
    id: 'che',
    baseName: 'ቸ',
    forms: forms([1, 'ቸ', 'čä'], [2, 'ቹ', 'ču'], [3, 'ቺ', 'či'], [4, 'ቻ', 'ča'], [5, 'ቼ', 'če'], [6, 'ች', 'č'], [7, 'ቾ', 'čo']),
    note: '💡 ቸ is romanized č: the "ch" sound, as in "chair".',
  },
  {
    id: 'khe',
    baseName: 'ኀ',
    forms: forms([1, 'ኀ', 'ḫä'], [2, 'ኁ', 'ḫu'], [3, 'ኂ', 'ḫi'], [4, 'ኃ', 'ḫa'], [5, 'ኄ', 'ḫe'], [6, 'ኅ', 'ḫ'], [7, 'ኆ', 'ḫo']),
    note: '💡 ኀ is romanized ḫ (h with breve below): a third H row from Ge\'ez. Sounds like ሀ (h) in modern Amharic. Spelling still matters!',
  },
  {
    id: 'ne',
    baseName: 'ነ',
    forms: forms([1, 'ነ', 'nä'], [2, 'ኑ', 'nu'], [3, 'ኒ', 'ni'], [4, 'ና', 'na'], [5, 'ኔ', 'ne'], [6, 'ን', 'n'], [7, 'ኖ', 'no']),
  },

  // ── Level 4 ──────────────────────────────────────────────────────────────
  {
    id: 'nye',
    baseName: 'ኘ',
    forms: forms([1, 'ኘ', 'ñä'], [2, 'ኙ', 'ñu'], [3, 'ኚ', 'ñi'], [4, 'ኛ', 'ña'], [5, 'ኜ', 'ñe'], [6, 'ኝ', 'ñ'], [7, 'ኞ', 'ño']),
    note: '💡 ኘ is romanized ñ: the "ny" sound, as in "canyon".',
  },
  {
    id: 'a',
    baseName: 'አ',
    forms: forms([1, 'አ', 'ä'], [2, 'ኡ', 'u'], [3, 'ኢ', 'i'], [4, 'ኣ', 'a'], [5, 'ኤ', 'e'], [6, 'እ', 'ə'], [7, 'ኦ', 'o']),
    note: '💡 The አ row is the pure vowel row: no consonant, just vowel sounds. አ starts with a soft glottal stop. In modern Amharic it sounds similar to ዐ.',
  },
  {
    id: 'ke',
    baseName: 'ከ',
    forms: forms([1, 'ከ', 'kä'], [2, 'ኩ', 'ku'], [3, 'ኪ', 'ki'], [4, 'ካ', 'ka'], [5, 'ኬ', 'ke'], [6, 'ክ', 'k'], [7, 'ኮ', 'ko']),
  },
  {
    id: 'hhe',
    baseName: 'ኸ',
    forms: forms([1, 'ኸ', 'ħä'], [2, 'ኹ', 'ħu'], [3, 'ኺ', 'ħi'], [4, 'ኻ', 'ħa'], [5, 'ኼ', 'ħe'], [6, 'ኽ', 'ħ'], [7, 'ኾ', 'ħo']),
    note: '💡 ኸ is romanized ħ (h-bar): a fourth H variant, sounds exactly like ሀ (h), ሐ (ḥ), and ኀ (ḫ) in modern Amharic. Mainly seen in dialects and older writing.',
    archaic: true,
  },
  {
    id: 'we',
    baseName: 'ወ',
    forms: forms([1, 'ወ', 'wä'], [2, 'ዉ', 'wu'], [3, 'ዊ', 'wi'], [4, 'ዋ', 'wa'], [5, 'ዌ', 'we'], [6, 'ው', 'w'], [7, 'ዎ', 'wo']),
  },

  // ── Level 5 ──────────────────────────────────────────────────────────────
  {
    id: 'gha',
    baseName: 'ዐ',
    forms: forms([1, 'ዐ', 'ʿä'], [2, 'ዑ', 'ʿu'], [3, 'ዒ', 'ʿi'], [4, 'ዓ', 'ʿa'], [5, 'ዔ', 'ʿe'], [6, 'ዕ', 'ʿ'], [7, 'ዖ', 'ʿo']),
    note: '💡 ዐ is romanized ʿ (the ayin sign): historically a voiced pharyngeal consonant like Arabic ع. In modern Amharic it sounds the same as አ.',
  },
  {
    id: 'ze',
    baseName: 'ዘ',
    forms: forms([1, 'ዘ', 'zä'], [2, 'ዙ', 'zu'], [3, 'ዚ', 'zi'], [4, 'ዛ', 'za'], [5, 'ዜ', 'ze'], [6, 'ዝ', 'z'], [7, 'ዞ', 'zo']),
  },
  {
    id: 'zhe',
    baseName: 'ዠ',
    forms: forms([1, 'ዠ', 'žä'], [2, 'ዡ', 'žu'], [3, 'ዢ', 'ži'], [4, 'ዣ', 'ža'], [5, 'ዤ', 'že'], [6, 'ዥ', 'ž'], [7, 'ዦ', 'žo']),
    note: '💡 ዠ is romanized ž: the "zh" sound, like "s" in "measure" or "g" in French "genre".',
  },
  {
    id: 'ye',
    baseName: 'የ',
    forms: forms([1, 'የ', 'yä'], [2, 'ዩ', 'yu'], [3, 'ዪ', 'yi'], [4, 'ያ', 'ya'], [5, 'ዬ', 'ye'], [6, 'ይ', 'y'], [7, 'ዮ', 'yo']),
  },
  {
    id: 'de',
    baseName: 'ደ',
    forms: forms([1, 'ደ', 'dä'], [2, 'ዱ', 'du'], [3, 'ዲ', 'di'], [4, 'ዳ', 'da'], [5, 'ዴ', 'de'], [6, 'ድ', 'd'], [7, 'ዶ', 'do']),
  },

  // ── Level 6 ──────────────────────────────────────────────────────────────
  {
    id: 'je',
    baseName: 'ጀ',
    forms: forms([1, 'ጀ', 'jä'], [2, 'ጁ', 'ju'], [3, 'ጂ', 'ji'], [4, 'ጃ', 'ja'], [5, 'ጄ', 'je'], [6, 'ጅ', 'j'], [7, 'ጆ', 'jo']),
  },
  {
    id: 'ge',
    baseName: 'ገ',
    forms: forms([1, 'ገ', 'gä'], [2, 'ጉ', 'gu'], [3, 'ጊ', 'gi'], [4, 'ጋ', 'ga'], [5, 'ጌ', 'ge'], [6, 'ግ', 'g'], [7, 'ጎ', 'go']),
  },
  {
    id: 'tte',
    baseName: 'ጠ',
    forms: forms([1, 'ጠ', 'ṭä'], [2, 'ጡ', 'ṭu'], [3, 'ጢ', 'ṭi'], [4, 'ጣ', 'ṭa'], [5, 'ጤ', 'ṭe'], [6, 'ጥ', 'ṭ'], [7, 'ጦ', 'ṭo']),
    note: '💡 ጠ is romanized ṭ (t with dot below): an emphatic ejective T, heavier and sharper than t.',
  },
  {
    id: 'cche',
    baseName: 'ጨ',
    forms: forms([1, 'ጨ', 'č̣ä'], [2, 'ጩ', 'č̣u'], [3, 'ጪ', 'č̣i'], [4, 'ጫ', 'č̣a'], [5, 'ጬ', 'č̣e'], [6, 'ጭ', 'č̣'], [7, 'ጮ', 'č̣o']),
    note: '💡 ጨ is romanized č̣: an emphatic ejective CH, sharper than č.',
  },
  {
    id: 'ppe',
    baseName: 'ጰ',
    forms: forms([1, 'ጰ', 'p̣ä'], [2, 'ጱ', 'p̣u'], [3, 'ጲ', 'p̣i'], [4, 'ጳ', 'p̣a'], [5, 'ጴ', 'p̣e'], [6, 'ጵ', 'p̣'], [7, 'ጶ', 'p̣o']),
    note: '💡 ጰ is romanized p̣ (p with dot below): an emphatic ejective P. Sounds like ፐ in modern Amharic.',
  },

  // ── Level 7 ──────────────────────────────────────────────────────────────
  {
    id: 'tse',
    baseName: 'ጸ',
    forms: forms([1, 'ጸ', 'ṣä'], [2, 'ጹ', 'ṣu'], [3, 'ጺ', 'ṣi'], [4, 'ጻ', 'ṣa'], [5, 'ጼ', 'ṣe'], [6, 'ጽ', 'ṣ'], [7, 'ጾ', 'ṣo']),
    note: '💡 ጸ is romanized ṣ (s with dot below): an emphatic "ts" sound.',
  },
  {
    id: 'tse2',
    baseName: 'ፀ',
    forms: forms([1, 'ፀ', 'ṣ́ä'], [2, 'ፁ', 'ṣ́u'], [3, 'ፂ', 'ṣ́i'], [4, 'ፃ', 'ṣ́a'], [5, 'ፄ', 'ṣ́e'], [6, 'ፅ', 'ṣ́'], [7, 'ፆ', 'ṣ́o']),
    note: '💡 ፀ is romanized ṣ́: an alternate form of ṣ. Same sound as ጸ in modern Amharic. Different spelling, same sound today.',
  },
  {
    id: 'fe',
    baseName: 'ፈ',
    forms: forms([1, 'ፈ', 'fä'], [2, 'ፉ', 'fu'], [3, 'ፊ', 'fi'], [4, 'ፋ', 'fa'], [5, 'ፌ', 'fe'], [6, 'ፍ', 'f'], [7, 'ፎ', 'fo']),
  },
  {
    id: 'pe',
    baseName: 'ፐ',
    forms: forms([1, 'ፐ', 'pä'], [2, 'ፑ', 'pu'], [3, 'ፒ', 'pi'], [4, 'ፓ', 'pa'], [5, 'ፔ', 'pe'], [6, 'ፕ', 'p'], [7, 'ፖ', 'po']),
    note: '💡 ፐ is mainly used in borrowed words. Sounds the same as ጰ in modern Amharic.',
  },

  // Labiovelar rows — only orders 3-7 exist (1st/2nd orders don't exist for these).
  {
    id: 'qwa',
    baseName: 'ቋ',
    labiovelar: true,
    forms: forms([3, 'ቊ', 'qwi'], [4, 'ቋ', 'qwa'], [5, 'ቌ', 'qwe'], [6, 'ቍ', 'qwə'], [7, 'ቈ', 'qwo']),
    note: '💡 ቋ (qwa) is a labiovelar: ቀ (q) with w-rounding. Only 5 of the 7 orders exist. The wa form ቋ is the most common.',
  },
  {
    id: 'khwa',
    baseName: 'ኋ',
    labiovelar: true,
    forms: forms([3, 'ኊ', 'ḫwi'], [4, 'ኋ', 'ḫwa'], [5, 'ኌ', 'ḫwe'], [6, 'ኍ', 'ḫwə'], [7, 'ኈ', 'ḫwo']),
    note: '💡 ኋ (ḫwa) is a labiovelar form of ኀ (ḫ). Sounds like h with w-rounding in modern Amharic.',
  },
  {
    id: 'kwa',
    baseName: 'ኳ',
    labiovelar: true,
    forms: forms([3, 'ኲ', 'kwi'], [4, 'ኳ', 'kwa'], [5, 'ኴ', 'kwe'], [6, 'ኵ', 'kwə'], [7, 'ኰ', 'kwo']),
    note: '💡 ኳ (kwa) is a labiovelar: ከ (k) with w-rounding. Appears in common words like እንኳን (enkwan, congratulations/welcome).',
  },
  {
    id: 'gwa',
    baseName: 'ጓ',
    labiovelar: true,
    forms: forms([3, 'ጒ', 'gwi'], [4, 'ጓ', 'gwa'], [5, 'ጔ', 'gwe'], [6, 'ጕ', 'gwə'], [7, 'ጐ', 'gwo']),
    note: '💡 ጓ (gwa) is a labiovelar: ገ (g) with w-rounding.',
  },
];

// ─── Levels ───────────────────────────────────────────────────────────────────
export const LEVELS = [
  { level: 1, rowIds: ['ha', 'le', 'he', 'me', 'se_old'] },
  { level: 2, rowIds: ['re', 'se', 'she', 'qe', 'be', 'qwa'] },
  { level: 3, rowIds: ['ve', 'te', 'che', 'khe', 'ne', 'khwa'] },
  { level: 4, rowIds: ['nye', 'a', 'ke', 'hhe', 'we', 'kwa'] },
  { level: 5, rowIds: ['gha', 'ze', 'zhe', 'ye', 'de'] },
  { level: 6, rowIds: ['je', 'ge', 'tte', 'cche', 'ppe', 'gwa'] },
  { level: 7, rowIds: ['tse', 'tse2', 'fe', 'pe'] },
];

// ─── Punctuation ──────────────────────────────────────────────────────────────
export const PUNCTUATION = [
  { char: '፡', name: 'Word separator', description: 'Separates words in traditional texts; modern Amharic uses spaces instead.' },
  { char: '።', name: 'Full stop', description: 'Ends a sentence, equivalent to a period.' },
  { char: '፣', name: 'Comma', description: 'Separates items in a list or clauses within a sentence.' },
  { char: '፤', name: 'Semicolon', description: 'Stronger pause than a comma; links related clauses.' },
  { char: '፥', name: 'Colon', description: 'Introduces a list or explanation.' },
  { char: '፦', name: 'Preface colon', description: 'Precedes quoted speech or dialogue.' },
  { char: '፧', name: 'Question mark', description: 'Marks a question; modern texts often use the Western ? instead.' },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Flat array of every character object across all rows.
 *  `id` format (`${rowId}_${order}`) and every field name are unchanged from
 *  before the forms[] refactor — this keeps existing progress keys and
 *  audio file paths byte-identical for already-saved user data. */
export function getAllChars(includeExtended = true) {
  return FIDEL_ROWS.flatMap(row => {
    if (!includeExtended && (row.archaic || row.labiovelar)) return [];
    return row.forms.map(form => ({
      id: `${row.id}_${form.order}`,
      char: form.char,
      romanization: form.romanization,
      order: form.order,
      rowId: row.id,
      rowBaseName: row.baseName,
      note: row.note || null,
      labiovelar: row.labiovelar || false,
      archaic: row.archaic || false,
      language: 'amharic',
    }));
  });
}

/** All characters belonging to the given level number.
 *  Pass includeExtended=true to include archaic/labiovelar rows. */
export function getLevelChars(levelNum, includeExtended = false) {
  const lvl = LEVELS.find(l => l.level === levelNum);
  if (!lvl) return [];
  const all = getAllChars();
  return all.filter(c => {
    if (!lvl.rowIds.includes(c.rowId)) return false;
    if (!includeExtended && (c.archaic || c.labiovelar)) return false;
    return true;
  });
}

/** Characters for a specific row by rowId. */
export function getRowChars(rowId) {
  return getAllChars().filter(c => c.rowId === rowId);
}

/** The row object for a given rowId. */
export function getRowById(rowId) {
  return FIDEL_ROWS.find(r => r.id === rowId) || null;
}

/** Level number that contains the given rowId, or null. */
export function getLevelForRow(rowId) {
  const lvl = LEVELS.find(l => l.rowIds.includes(rowId));
  return lvl ? lvl.level : null;
}

/** All rows for a given level number.
 *  Pass includeExtended=true to include archaic/labiovelar rows. */
export function getLevelRows(levelNum, includeExtended = false) {
  const lvl = LEVELS.find(l => l.level === levelNum);
  if (!lvl) return [];
  return FIDEL_ROWS.filter(r => {
    if (!lvl.rowIds.includes(r.id)) return false;
    if (!includeExtended && (r.archaic || r.labiovelar)) return false;
    return true;
  });
}
