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
  { id: 'aw_banat',  text: 'بَنَات', correct: 'banaat',  distractors: ['baneet', 'banoot'], meaning: 'girls' },
  { id: 'aw_nabat',  text: 'نَبَات', correct: 'nabaat',  distractors: ['nabeet', 'naboot'], meaning: 'plant' },
  { id: 'aw_tibn',   text: 'تِبْن',  correct: 'tibn',    distractors: ['tabn',   'tubn'],   meaning: 'straw' },
  { id: 'aw_ibn',    text: 'ابْن',   correct: 'ibn',     distractors: ['abn',    'ubn'],    meaning: 'son' },
  { id: 'aw_bunn',   text: 'بُنّ',   correct: 'bunn',    distractors: ['binn',   'bann'],   meaning: 'coffee beans' },
  { id: 'aw_thabat', text: 'ثَبَات', correct: 'thabaat', distractors: ['thabeet', 'thaboot'], meaning: 'steadiness' },
  // Level 2 adds و ي ل م ه ة
  { id: 'aw_bayt',   text: 'بَيْت',  correct: 'bayt',   distractors: ['beet',   'boot'],   meaning: 'house' },
  { id: 'aw_layl',   text: 'لَيْل',  correct: 'layl',   distractors: ['leel',   'lool'],   meaning: 'night' },
  { id: 'aw_yawm',   text: 'يَوْم',  correct: 'yawm',   distractors: ['yoom',   'yeem'],   meaning: 'day' },
  { id: 'aw_nur',    text: 'نُور',   correct: 'noor',   distractors: ['naar',   'neer'],   meaning: 'light' },
  { id: 'aw_laban',  text: 'لَبَن',  correct: 'laban',  distractors: ['liban',  'luban'],  meaning: 'milk / yogurt' },
  { id: 'aw_mahina', text: 'مِهْنَة', correct: 'mihna',  distractors: ['mahna',  'muhna'],  meaning: 'profession' },
  // ── Added 2026-12-18 to bring every level to 10 (each uses that level's new letters) ──
  // Level 1: ا ب ت ث ن
  { id: 'aw_nabt',      text: 'نَبْت',      correct: 'nabt',       distractors: ['nibt',     'nubt'],      meaning: 'sprouts / young plants' },
  // Level 2: و ي ل م ه ة
  { id: 'aw_lawn',      text: 'لَوْن',      correct: 'lawn',       distractors: ['loon',     'leen'],      meaning: 'colour' },
  { id: 'aw_nawm',      text: 'نَوْم',      correct: 'nawm',       distractors: ['noom',     'neem'],      meaning: 'sleep' },
  { id: 'aw_thum',      text: 'ثُوم',       correct: 'thoom',      distractors: ['thaam',    'theem'],     meaning: 'garlic' },
  { id: 'aw_laymun',    text: 'لَيْمُون',   correct: 'laymoon',    distractors: ['leemoon',  'loomoon'],   meaning: 'lemon' },
  { id: 'aw_tamam',     text: 'تَمَام',     correct: 'tamaam',     distractors: ['tameem',   'tamoom'],    meaning: 'perfect / complete' },
  // Level 3: ج ح خ
  { id: 'aw_jamil',     text: 'جَمِيل',     correct: 'jameel',     distractors: ['jimeel',   'jumeel'],    meaning: 'beautiful' },
  { id: 'aw_halib',     text: 'حَلِيب',     correct: 'Haleeb',     distractors: ['Hileeb',   'Huleeb'],    meaning: 'milk' },
  { id: 'aw_lahm',      text: 'لَحْم',      correct: 'laHm',       distractors: ['liHm',     'luHm'],      meaning: 'meat' },
  { id: 'aw_khayma',    text: 'خَيْمَة',    correct: 'khayma',     distractors: ['kheema',   'khooma'],    meaning: 'tent' },
  { id: 'aw_jabal',     text: 'جَبَل',      correct: 'jabal',      distractors: ['jibal',    'jubal'],     meaning: 'mountain' },
  { id: 'aw_najm',      text: 'نَجْم',      correct: 'najm',       distractors: ['nijm',     'nujm'],      meaning: 'star' },
  // Level 4: د ذ ر ز
  { id: 'aw_walad',     text: 'وَلَد',      correct: 'walad',      distractors: ['wilad',    'wulad'],     meaning: 'boy' },
  { id: 'aw_dhahab',    text: 'ذَهَب',      correct: 'dhahab',     distractors: ['dhihab',   'dhuhab'],    meaning: 'gold' },
  // Level 5: س ش ص ض
  { id: 'aw_shams',     text: 'شَمْس',      correct: 'shams',      distractors: ['shims',    'shums'],     meaning: 'sun' },
  { id: 'aw_sayyara',   text: 'سَيَّارَة',  correct: 'sayyaara',   distractors: ['siyyaara', 'suyyaara'],  meaning: 'car' },
  { id: 'aw_sabah',     text: 'صَبَاح',     correct: 'SabaaH',     distractors: ['SibaaH',   'SubaaH'],    meaning: 'morning' },
  { id: 'aw_bayd',      text: 'بَيْض',      correct: 'bayD',       distractors: ['beeD',     'booD'],      meaning: 'eggs' },
  { id: 'aw_shajara',   text: 'شَجَرَة',    correct: 'shajara',    distractors: ['shijara',  'shujara'],   meaning: 'tree' },
  { id: 'aw_salam',     text: 'سَلَام',     correct: 'salaam',     distractors: ['silaam',   'sulaam'],    meaning: 'peace' },
  // Level 6: ف ق ك ى
  { id: 'aw_kitab',     text: 'كِتَاب',     correct: 'kitaab',     distractors: ['kataab',   'kutaab'],    meaning: 'book' },
  { id: 'aw_qalam',     text: 'قَلَم',      correct: 'qalam',      distractors: ['qilam',    'qulam'],     meaning: 'pen' },
  { id: 'aw_fil',       text: 'فِيل',       correct: 'feel',       distractors: ['fool',     'faal'],      meaning: 'elephant' },
  { id: 'aw_qamar',     text: 'قَمَر',      correct: 'qamar',      distractors: ['qimar',    'qumar'],     meaning: 'moon' },
  { id: 'aw_samak',     text: 'سَمَك',      correct: 'samak',      distractors: ['simak',    'sumak'],     meaning: 'fish' },
  { id: 'aw_kalb',      text: 'كَلْب',      correct: 'kalb',       distractors: ['kilb',     'kulb'],      meaning: 'dog' },
  { id: 'aw_burtuqal',  text: 'بُرْتُقَال', correct: 'burtuqaal',  distractors: ['birtuqaal', 'bartuqaal'], meaning: 'orange (fruit)' },
  { id: 'aw_mustashfa', text: 'مُسْتَشْفَى', correct: 'mustashfaa', distractors: ['mistashfaa', 'mastashfaa'], meaning: 'hospital' },
  { id: 'aw_kursi',     text: 'كُرْسِي',    correct: 'kursee',     distractors: ['kirsee',   'karsee'],    meaning: 'chair' },
  { id: 'aw_sadiq',     text: 'صَدِيق',     correct: 'Sadeeq',     distractors: ['Sideeq',   'Sudeeq'],    meaning: 'friend' },
  // Level 7: ط ظ ع غ (no hamza words: hamza letters are optional extras)
  { id: 'aw_talib',     text: 'طَالِب',     correct: 'Taalib',     distractors: ['Toolib',   'Teelib'],    meaning: 'student' },
  { id: 'aw_ayn',       text: 'عَيْن',      correct: '3ayn',       distractors: ['3een',     '3oon'],      meaning: 'eye' },
  { id: 'aw_taam',      text: 'طَعَام',     correct: 'Ta3aam',     distractors: ['Ti3aam',   'Tu3aam'],    meaning: 'food' },
  { id: 'aw_zill',      text: 'ظِلّ',       correct: 'Zill',       distractors: ['Zall',     'Zull'],      meaning: 'shade / shadow' },
  { id: 'aw_ghurfa',    text: 'غُرْفَة',    correct: 'ghurfa',     distractors: ['gharfa',   'ghirfa'],    meaning: 'room' },
  { id: 'aw_matam',     text: 'مَطْعَم',    correct: 'maT3am',     distractors: ['miT3am',   'muT3am'],    meaning: 'restaurant' },
  { id: 'aw_tabib',     text: 'طَبِيب',     correct: 'Tabeeb',     distractors: ['Tibeeb',   'Tubeeb'],    meaning: 'doctor' },
  { id: 'aw_ilm',       text: 'عِلْم',      correct: '3ilm',       distractors: ['3alm',     '3ulm'],      meaning: 'knowledge / science' },
  { id: 'aw_shughl',    text: 'شُغْل',      correct: 'shughl',     distractors: ['shaghl',   'shighl'],    meaning: 'work' },
  { id: 'aw_asir',      text: 'عَصِير',     correct: '3aSeer',     distractors: ['3iSeer',   '3uSeer'],    meaning: 'juice' },
  // ── Added 2026-12-18: Levels 1-3 raised to 15/20/20, so a 10-word drill is a
  //    sample, not the whole list every time (learners would memorise shapes)
  // Level 1: ا ب ت ث ن
  { id: 'aw_nabatat',  text: 'نَبَاتَات', correct: 'nabaataat', distractors: ['nabeetaat', 'nabootaat'], meaning: 'plants' },
  { id: 'aw_bintan',   text: 'بِنْتَان',  correct: 'bintaan',   distractors: ['bantaan',   'buntaan'],   meaning: 'two girls' },
  { id: 'aw_ibnan',    text: 'ابْنَان',   correct: 'ibnaan',    distractors: ['abnaan',    'ubnaan'],    meaning: 'two sons' },
  { id: 'aw_batt',     text: 'بَاتّ',     correct: 'baatt',     distractors: ['beett',     'boott'],     meaning: 'definite / final (decision)' },
  { id: 'aw_thabt',    text: 'ثَبْت',     correct: 'thabt',     distractors: ['thibt',     'thubt'],     meaning: 'record / list' },
  // Level 2: و ي ل م ه ة
  { id: 'aw_tin',      text: 'تِين',      correct: 'teen',      distractors: ['taan',      'toon'],      meaning: 'figs' },
  { id: 'aw_yatim',    text: 'يَتِيم',    correct: 'yateem',    distractors: ['yataam',    'yatoom'],    meaning: 'orphan' },
  { id: 'aw_layla',    text: 'لَيْلَة',   correct: 'layla',     distractors: ['leela',     'loola'],     meaning: 'a night' },
  { id: 'aw_huna',     text: 'هُنَا',     correct: 'hunaa',     distractors: ['hinaa',     'hanaa'],     meaning: 'here' },
  { id: 'aw_milyun',   text: 'مِلْيُون',  correct: 'milyoon',   distractors: ['malyoon',   'mulyoon'],   meaning: 'million' },
  { id: 'aw_nihaya',   text: 'نِهَايَة',  correct: 'nihaaya',   distractors: ['nahaaya',   'nuhaaya'],   meaning: 'end' },
  { id: 'aw_muhimm',   text: 'مُهِمّ',    correct: 'muhimm',    distractors: ['mahimm',    'mihimm'],    meaning: 'important' },
  { id: 'aw_yawmi',    text: 'يَوْمِي',   correct: 'yawmee',    distractors: ['yoomee',    'yeemee'],    meaning: 'daily' },
  { id: 'aw_huwa',     text: 'هُوَ',      correct: 'huwa',      distractors: ['hiwa',      'hawa'],      meaning: 'he' },
  { id: 'aw_hiya',     text: 'هِيَ',      correct: 'hiya',      distractors: ['huya',      'haya'],      meaning: 'she' },
  // Level 3: ج ح خ
  { id: 'aw_hajm',     text: 'حَجْم',     correct: 'Hajm',      distractors: ['Hijm',      'Hujm'],      meaning: 'size' },
  { id: 'aw_khayl',    text: 'خَيْل',     correct: 'khayl',     distractors: ['kheel',     'khool'],     meaning: 'horses' },
  { id: 'aw_jamal',    text: 'جَمَل',     correct: 'jamal',     distractors: ['jimal',     'jumal'],     meaning: 'camel' },
  { id: 'aw_hayat',    text: 'حَيَاة',    correct: 'Hayaa',     distractors: ['Hiyaa',     'Huyaa'],     meaning: 'life' },
  { id: 'aw_nakhl',    text: 'نَخْل',     correct: 'nakhl',     distractors: ['nikhl',     'nukhl'],     meaning: 'palm trees' },
  { id: 'aw_khal',     text: 'خَال',      correct: 'khaal',     distractors: ['khool',     'kheel'],     meaning: 'uncle (mother\'s brother)' },
  { id: 'aw_jaww',     text: 'جَوّ',      correct: 'jaww',      distractors: ['jiww',      'juww'],      meaning: 'weather / atmosphere' },
  { id: 'aw_milh',     text: 'مِلْح',     correct: 'milH',      distractors: ['malH',      'mulH'],      meaning: 'salt' },
  { id: 'aw_janna',    text: 'جَنَّة',    correct: 'janna',     distractors: ['jinna',     'junna'],     meaning: 'garden / paradise' },
  { id: 'aw_habl',     text: 'حَبْل',     correct: 'Habl',      distractors: ['Hibl',      'Hubl'],      meaning: 'rope' },
  // Level 7 top-up after the hamza/ع reshuffle (2026-12-18)
  { id: 'aw_tawila',   text: 'طَاوِلَة',  correct: 'Taawila',  distractors: ['Teewila', 'Toowila'], meaning: 'table' },
  // Level 6 top-up after ك moved to Level 4 (2026-12-18): ف ق words
  { id: 'aw_fikra',   text: 'فِكْرَة',  correct: 'fikra',   distractors: ['fakra',  'fukra'],   meaning: 'idea' },
  { id: 'aw_qalb',    text: 'قَلْب',    correct: 'qalb',    distractors: ['qilb',   'qulb'],    meaning: 'heart' },
  { id: 'aw_safar',   text: 'سَفَر',    correct: 'safar',   distractors: ['sifar',  'sufar'],   meaning: 'travel' },
  { id: 'aw_finjan',  text: 'فِنْجَان', correct: 'finjaan', distractors: ['fanjaan', 'funjaan'], meaning: 'cup (for coffee)' },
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
// `language` tells the audio fallback to use an Arabic voice (and to read the
// word without a case ending); without it, words with no recording were silent
export const ARABIC_LEVEL_WORDS = ARABIC_WORDS.reduce((byLevel, w) => {
  const level = getTextLevel(w.text);
  (byLevel[level] ||= []).push({ ...w, language: 'arabic' });
  return byLevel;
}, {});
