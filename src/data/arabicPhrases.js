// Arabic Common Phrases, shown in the shared Phrases page (CommonPhrases.jsx)
// through scripts.js's `PHRASES` adapter. Freshly curated for Arabic, not a
// translation of amharicPhrases.js.
//
// Content rules (decided 2026-12-18, see STATE.md):
// - Modern Standard Arabic only, no dialect.
// - Fully vowelled (the page can hide short vowels with its toggle).
// - No case endings at the end of a phrase: كِتَاب, not كِتَابٌ. Endings that
//   are always pronounced inside fixed expressions are kept (as-salaamu
//   3alaykum, al-Hamdu lillaah), and fixed adverbs keep their -an
//   (shukran, marHaban, ahlan), since that's how everyone says them.
// - `dialects`: optional { egy|lev|gulf|magh: { arabic?, transliteration,
//   note? } } for phrases a dialect says differently. Shown only as a written
//   "In Egyptian: …" line when the learner picks that dialect (src/utils/
//   dialect.js); never audio, never quizzed. Leave out `arabic` when only the
//   pronunciation differs (قَهْوَة is "ahwa" in Egypt). Fully vowelled.
//   Egyptian was drafted and given a first-pass check by the user (not fully
//   native); every dialect still needs a native reviewer.
// - `formal: true` marks phrases that are correct MSA but stiff in everyday
//   speech (people use their dialect instead). The page shows a FORMAL badge,
//   and the note lists the common conversational versions by region. That's
//   the only place dialect appears: in notes, never as content to learn.
// - Arabizi romanization: capitals for heavy letters (H S D T Z), th dh kh
//   sh gh, j, q, 3 for ع, ' for ء, doubled long vowels. A word-initial hamza
//   isn't written (ahlan, not 'ahlan).
//
// No requiredLevel here: a phrase unlocks automatically once every letter in
// it has been taught (scripts.js computes it from the letters), so nothing
// needs re-tagging if the alphabet levels change.
//
// Ids are prefixed `ar_` so they can't collide with Amharic phrase ids in
// phraseProgress. The first 12 ids are from the original starter set and are
// kept so existing practice history still applies.
//
// NEEDS NATIVE-SPEAKER REVIEW before shipping.

export const ARABIC_CATEGORIES = {
  greetings:  'Greetings',
  politeness: 'Politeness',
  basics:     'Basics',
  travel:     'Travel',
  food:       'Food',
  places:     'Places',
  language:   'Language',
  culture:    'Culture',
};

export const ARABIC_CATEGORY_ORDER = ['greetings', 'politeness', 'basics', 'travel', 'food', 'places', 'language', 'culture'];

// ── Levantine and Gulf versions (drafted 2026-12-21, BETA: not yet checked by
// native speakers). Kept apart from the phrase list and merged in below, so the
// main list stays readable. Keyed by phrase id → { dialectId: version }.
// `lev` and `gulf` are group-level: every country in the group inherits them
// (see dialectEntry in src/utils/dialect.js); country ids (ps, jo, sa) override
// only where that country clearly differs.
// `also`: a country inside the group that says it differently, shown as an extra
// line under the group's version and accepted in Type mode.
const MORE_DIALECTS = {
  ar_good_morning:    { lev: { transliteration: 'SabaaH il-khayr' }, gulf: { transliteration: 'SabaaH il-khayr' } },
  ar_good_evening:    { lev: { transliteration: 'masa l-khayr' }, gulf: { transliteration: 'masa l-khayr' } },
  ar_see_you:         { lev: { arabic: 'بْشُوفَك بَعْدِين', transliteration: 'bshoofak ba3deen', note: 'To a woman: bshoofik.' },
                        gulf: { arabic: 'نْشُوفَك بَعْدِين', transliteration: 'nshoofak ba3deen', note: 'Literally "we\'ll see you later".' } },
  ar_how_are_you:     { lev: { arabic: 'كِيفَك', transliteration: 'kifak', note: 'To a woman: كِيفِك (kifik).' },
                        gulf: { arabic: 'شْلُونَك', transliteration: 'shlonak', note: 'To a woman: shlonich (Kuwait) or shlonik.',
                          also: [{ where: 'Saudi', arabic: 'كَيْف حَالَك', transliteration: 'kayf Haalak', note: 'To a woman: kayf Haalik.' }] } },
  ar_fine:            { lev: { arabic: 'مْنِيح', transliteration: 'mneeH', note: 'A woman says مْنِيحَة (mneeHa).' },
                        gulf: { arabic: 'زَيْن', transliteration: 'zayn', note: 'A woman says zayna. بِخَيْر (bikhayr) is common too.' } },
  ar_alhamdulillah:   { lev: { transliteration: 'il-Hamdilla' } },
  ar_nice_to_meet:    { lev: { arabic: 'تْشَرَّفْنَا', transliteration: 'tsharrafna' }, gulf: { arabic: 'تْشَرَّفْنَا', transliteration: 'tsharrafna' } },
  ar_please:          { lev: { arabic: 'مِنْ فَضْلَك', transliteration: 'min faDlak', note: 'To a woman: min faDlik. لَوْ سَمَحْت (law samaHt) is just as common.' },
                        gulf: { arabic: 'لَوْ سَمَحْت', transliteration: 'law samaHt', note: 'To a woman: law samaHti.' } },
  ar_yes:             { lev: { arabic: 'إِي', transliteration: 'ee', note: 'Also آه (aah).' }, gulf: { arabic: 'إِي', transliteration: 'ee', note: 'Also نَعَم (na3am), more politely.' } },
  ar_no:              { lev: { arabic: 'لَأ', transliteration: "la'" } },
  ar_whats_your_name: { lev: { arabic: 'شُو اسْمَك', transliteration: 'shu ismak', note: 'To a woman: shu ismik.' },
                        gulf: { arabic: 'شِسْمَك', transliteration: 'shismak', note: 'To a woman: shismich (Kuwait) or shismik.',
                          also: [{ where: 'Saudi', arabic: 'وِشْ اسْمَك', transliteration: 'wish ismak', note: 'To a woman: wish ismik.' }] } },
  ar_i_dont_understand: { lev: { arabic: 'مَا فْهِمْت', transliteration: 'ma fhimt', note: 'Literally "I didn\'t understand".' },
                        gulf: { arabic: 'مَا فَهَمْت', transliteration: 'ma fahamt' } },
  ar_what:            { lev: { arabic: 'شُو', transliteration: 'shu' }, gulf: { arabic: 'شِنُو', transliteration: 'shinu', also: [{ where: 'Saudi', arabic: 'وِش', transliteration: 'wish' }] } },
  ar_how_much:        { lev: { arabic: 'قَدَّيْش', transliteration: "'addaysh", note: 'Often بْقَدَّيْش (b\'addaysh), "for how much?".' } },
  ar_i_want:          { lev: { arabic: 'بِدِّي', transliteration: 'biddee' }, gulf: { arabic: 'أَبِي', transliteration: 'abee', also: [{ where: 'Saudi', arabic: 'أَبْغَى', transliteration: 'abgha' }] } },
  ar_where_bathroom:  { lev: { arabic: 'وَيْن الْحَمَّام', transliteration: 'wayn il-Hammaam' }, gulf: { arabic: 'وَيْن الْحَمَّام', transliteration: 'wayn il-Hammaam' } },
  ar_hotel:           { lev: { transliteration: "fundu'" }, gulf: { transliteration: 'fundug' } },
  ar_water:           { lev: { arabic: 'مَيّ', transliteration: 'mayy', note: 'Also مَيِّة (mayye), especially in Syria and Palestine.' }, gulf: { arabic: 'مَاي', transliteration: 'maay' } },
  ar_bread:           { lev: { arabic: 'خِبْز', transliteration: 'khibz' } },
  ar_coffee:          { lev: { transliteration: "'ahwe" }, gulf: { transliteration: 'gahwa' } },
  ar_the_bill:        { lev: { transliteration: 'il-Hisaab' }, gulf: { transliteration: 'il-Hisaab' } },
  ar_speak_english:   { lev: { arabic: 'بْتِحْكِي إِنْجْلِيزِي', transliteration: 'btiHki ingleezi', note: 'Same form to a man or a woman.' },
                        gulf: { arabic: 'تِتْكَلَّم إِنْجْلِيزِي', transliteration: 'titkallam ingleezi', note: 'To a woman: titkallameen.' } },
  ar_arabic_language: { lev: { arabic: 'الْعَرَبِي', transliteration: 'il-3arabi' }, gulf: { arabic: 'الْعَرَبِي', transliteration: 'il-3arabi' } },
  ar_where_from:      { lev: { arabic: 'مِن وَيْن إِنْتَ', transliteration: 'min wayn inta', note: 'To a woman: min wayn inti.' },
                        gulf: { arabic: 'مِن وَيْن إِنْتَ', transliteration: 'min wayn inta', note: 'To a woman: min wayn inti.' } },
  ar_and_you:         { lev: { arabic: 'وِإِنْتَ', transliteration: 'w-inta', note: 'To a woman: w-inti.' }, gulf: { arabic: 'وِإِنْتَ', transliteration: 'w-inta', note: 'To a woman: w-inti.' } },
  ar_near:            { lev: { transliteration: "'areeb" }, gulf: { transliteration: 'gareeb' } },
  ar_phone:           { lev: { arabic: 'مُوبَايِل', transliteration: 'mobaayil' }, gulf: { arabic: 'جَوَّال', transliteration: 'jawwaal', note: 'A mobile phone; تِلِفُون (tilifoon) for a landline.' } },
  ar_money:           { lev: { arabic: 'مَصَارِي', transliteration: 'maSaari' }, gulf: { arabic: 'فْلُوس', transliteration: 'floos' } },
  ar_i_dont_know:     { lev: { arabic: 'مَا بَعْرِف', transliteration: 'ma ba3rif' }, gulf: { arabic: 'مَا أَدْرِي', transliteration: 'ma adri' } },
  ar_very_good:       { lev: { arabic: 'كْتِير مْنِيح', transliteration: 'kteer mneeH' }, gulf: { arabic: 'زَيْن وَايِد', transliteration: 'zayn waayid', also: [{ where: 'Saudi', arabic: 'مَرَّة زَيْن', transliteration: 'marra zayn' }] } },
  ar_family:          { lev: { arabic: 'عِيلِة', transliteration: '3eele' }, gulf: { arabic: 'عَايْلَة', transliteration: '3ayla' } },
  ar_now:             { lev: { arabic: 'هَلَّق', transliteration: "halla'", also: [{ where: 'Palestine, Jordan', arabic: 'هَسَّا', transliteration: 'hassa' }] },
                        gulf: { arabic: 'الْحِين', transliteration: 'il-Heen' } },
  ar_my_brother:      { lev: { arabic: 'خَيِّي', transliteration: 'khayyi', note: 'Warm and informal, also used for a close friend.' }, gulf: { arabic: 'أَخُوي', transliteration: 'akhooy' } },
  ar_do_you_want:     { lev: { arabic: 'بِدَّك', transliteration: 'biddak', note: 'Said as a question. To a woman: biddik.' },
                        gulf: { arabic: 'تَبِي', transliteration: 'tabee', note: 'Said as a question. To a woman: tabeen.',
                          also: [{ where: 'Saudi', arabic: 'تَبْغَى', transliteration: 'tabgha', note: 'To a woman: tabgheen.' }] } },
  ar_i_like:          { lev: { arabic: 'بْحِبّ', transliteration: 'bHibb' }, gulf: { arabic: 'أَحِبّ', transliteration: 'aHibb' } },
  ar_food:            { lev: { arabic: 'أَكْل', transliteration: 'akl' }, gulf: { arabic: 'أَكِل', transliteration: 'akil' } },
  ar_can_i:           { lev: { arabic: 'فِينِي', transliteration: 'feeni', note: 'Said as a question: فِينِي…؟', also: [{ where: 'Palestine, Jordan', arabic: 'بَقْدَر', transliteration: "ba'dar" }] },
                        gulf: { arabic: 'أَقْدَر', transliteration: 'agdar', note: 'Said as a question: أَقْدَر…؟' } },
  ar_little_arabic:   { lev: { arabic: 'بَحْكِي عَرَبِي شْوَي', transliteration: 'baHki 3arabi shway' }, gulf: { arabic: 'أَتْكَلَّم عَرَبِي شْوَيّ', transliteration: 'atkallam 3arabi shway' } },
  ar_tafaddal:        { lev: { arabic: 'تْفَضَّل', transliteration: 'tfaDDal', note: 'To a woman: tfaDDali.' }, gulf: { arabic: 'تْفَضَّل', transliteration: 'tfaDDal', note: 'To a woman: tfaDDali.' } },
};

export const ARABIC_PHRASES = [
  // ── Greetings ──────────────────────────────────────────────────────────────
  { id: 'ar_hello', category: 'greetings', arabic: 'مَرْحَبًا', transliteration: 'marHaban', meaning: 'hello' },
  { id: 'ar_salam', category: 'greetings', arabic: 'السَّلَامُ عَلَيْكُم', transliteration: 'as-salaamu 3alaykum', meaning: 'peace be upon you (hello)',
    note: 'The most common greeting across the Arab and Muslim world. The reply is وَعَلَيْكُمُ السَّلَام (wa 3alaykumu s-salaam).' },
  { id: 'ar_good_morning', category: 'greetings', arabic: 'صَبَاح الْخَيْر', transliteration: 'SabaaH al-khayr', meaning: 'good morning',
    note: 'Literally "morning of goodness". The usual reply is صَبَاح النُّور (SabaaH an-noor), "morning of light".',
    dialects: { egy: { arabic: 'صَبَاح الْخِير', transliteration: 'SabaaH il-kheer' } }, },
  { id: 'ar_good_evening', category: 'greetings', arabic: 'مَسَاء الْخَيْر', transliteration: "masaa' al-khayr", meaning: 'good evening',
    dialects: { egy: { arabic: 'مَسَاء الْخِير', transliteration: 'masaa\' il-kheer' } }, },
  { id: 'ar_goodbye', category: 'greetings', arabic: 'مَعَ السَّلَامَة', transliteration: 'ma3a s-salaama', meaning: 'goodbye',
    note: 'Literally "with safety". Said by the person staying to the person leaving, and often the other way round too.' },
  { id: 'ar_see_you', category: 'greetings', arabic: 'إِلَى اللِّقَاء', transliteration: "ilaa l-liqaa'", meaning: 'see you later / goodbye',
    note: 'Literally "until the meeting". Slightly more formal than مَعَ السَّلَامَة (ma3a s-salaama), and it suggests you expect to meet again. The ى at the end of إِلَى is an alif maqsura: it sounds like a long "aa".',
    dialects: { egy: { arabic: 'أَشُوفَك بَعْدِين', transliteration: 'ashoofak ba3deen', note: 'Literally "I\'ll see you later". To a woman: ashoofik.' } }, },
  { id: 'ar_welcome', category: 'greetings', arabic: 'أَهْلًا وَسَهْلًا', transliteration: 'ahlan wa sahlan', meaning: 'welcome' },
  { id: 'ar_how_are_you', category: 'greetings', arabic: 'كَيْفَ حَالُك', transliteration: 'kayfa Haaluk', meaning: 'how are you?' ,
    formal: true, note: 'In conversation: Levant "kifak?" or "kif Haalak?", Egypt "izzayyak?", Gulf "shlonak?". To a woman: kifik, izzayyik, shlonich.',
    dialects: { egy: { arabic: 'إِزَّيَّك', transliteration: 'izzayyak', note: 'To a woman: إِزَّيِّك (izzayyik).' } }, },
  { id: 'ar_fine', category: 'greetings', arabic: 'بِخَيْر', transliteration: 'bikhayr', meaning: "fine / I'm well",
    dialects: { egy: { arabic: 'كُوَيِّس', transliteration: 'kwayyis', note: 'A woman says كُوَيِّسَة (kwayyisa). Often followed by il-Hamdu lillaah.' } }, },
  { id: 'ar_alhamdulillah', category: 'greetings', arabic: 'الْحَمْدُ لِلَّه', transliteration: 'al-Hamdu lillaah', meaning: 'praise be to God',
    note: 'The everyday answer to "how are you?", often on its own or after بِخَيْر (bikhayr).',
    dialects: { egy: { transliteration: 'il-Hamdu lillaah' } }, },
  { id: 'ar_nice_to_meet', category: 'greetings', arabic: 'تَشَرَّفْنَا', transliteration: 'tasharrafnaa', meaning: 'nice to meet you',
    dialects: { egy: { arabic: 'اِتْشَرَّفْنَا', transliteration: 'itsharrafna' } }, },

  // ── Politeness ─────────────────────────────────────────────────────────────
  { id: 'ar_thanks', category: 'politeness', arabic: 'شُكْرًا', transliteration: 'shukran', meaning: 'thank you',
    note: 'For "thank you very much", add جَزِيلًا: شُكْرًا جَزِيلًا (shukran jazeelan).' },
  { id: 'ar_youre_welcome', category: 'politeness', arabic: 'عَفْوًا', transliteration: '3afwan', meaning: "you're welcome / excuse me" },
  { id: 'ar_please', category: 'politeness', arabic: 'مِنْ فَضْلِك', transliteration: 'min faDlik', meaning: 'please',
    dialects: { egy: { arabic: 'مِنْ فَضْلَك', transliteration: 'min faDlak', note: 'To a woman: مِنْ فَضْلِك (min faDlik).' } }, },
  { id: 'ar_sorry', category: 'politeness', arabic: 'آسِف', transliteration: 'aasif', meaning: 'sorry',
    note: 'This is the form a man uses. A woman says آسِفَة (aasifa).' },

  // ── Basics ─────────────────────────────────────────────────────────────────
  { id: 'ar_yes', category: 'basics', arabic: 'نَعَم', transliteration: 'na3am', meaning: 'yes',
    dialects: { egy: { arabic: 'أَيْوَه', transliteration: 'aywa' } }, },
  { id: 'ar_no', category: 'basics', arabic: 'لَا', transliteration: 'laa', meaning: 'no',
    dialects: { egy: { arabic: 'لَأ', transliteration: 'la\'' } }, },
  { id: 'ar_my_name_is', category: 'basics', arabic: 'اِسْمِي', transliteration: 'ismee', meaning: 'my name is …' },
  { id: 'ar_whats_your_name', category: 'basics', arabic: 'مَا اسْمُك', transliteration: 'maa ismuk', meaning: 'what is your name?' ,
    formal: true, note: 'In conversation: Levant "shu ismak?", Egypt "ismak eh?", Gulf "aysh ismak?", Maghreb "shnu smitek?".',
    dialects: { egy: { arabic: 'اِسْمَك إِيه', transliteration: 'ismak eh', note: 'To a woman: اِسْمِك إِيه (ismik eh).' } }, },
  { id: 'ar_i_dont_understand', category: 'basics', arabic: 'لَا أَفْهَم', transliteration: 'laa afham', meaning: "I don't understand" ,
    formal: true, note: 'In conversation: Levant "mish faahim" or "ma fhimt", Egypt "mish faahim", Gulf "ma fahamt". A woman says faahma instead of faahim.',
    dialects: { egy: { arabic: 'مِش فَاهِم', transliteration: 'mish faahim', note: 'A woman says مِش فَاهْمَة (mish faahma).' } }, },
  { id: 'ar_what', category: 'basics', arabic: 'مَاذَا', transliteration: 'maadhaa', meaning: 'what?' ,
    formal: true, note: 'In conversation: Levant "shu?", Egypt "eh?", Gulf "aysh?" or "shinu?", Maghreb "ash?".',
    dialects: { egy: { arabic: 'إِيه', transliteration: 'eh' } }, },
  { id: 'ar_how_much', category: 'basics', arabic: 'بِكَم', transliteration: 'bikam', meaning: 'how much (does it cost)?',
    dialects: { egy: { arabic: 'بِكَام', transliteration: 'bikaam' } }, },
  { id: 'ar_i_want', category: 'basics', arabic: 'أُرِيد', transliteration: 'ureed', meaning: 'I want' ,
    formal: true, note: 'In conversation: Levant "biddi", Egypt "3aayiz" (a woman: 3ayza), Gulf "abi" or "abgha", Morocco "bghit".',
    dialects: { egy: { arabic: 'عَايِز', transliteration: '3aayiz', note: 'A woman says عَايْزَة (3ayza).' } }, },

  // ── Travel ─────────────────────────────────────────────────────────────────
  { id: 'ar_where_bathroom', category: 'travel', arabic: 'أَيْنَ الْحَمَّام', transliteration: 'ayna l-Hammaam', meaning: 'where is the bathroom?' ,
    formal: true, note: 'In conversation: Levant "wayn il-Hammaam?", Egypt "feen il-Hammaam?", Gulf "wayn al-Hammaam?".',
    dialects: { egy: { arabic: 'فِين الْحَمَّام', transliteration: 'feen il-Hammaam' } }, },
  { id: 'ar_hotel', category: 'travel', arabic: 'فُنْدُق', transliteration: 'funduq', meaning: 'hotel',
    dialects: { egy: { transliteration: 'fundu\'', note: 'In Egyptian Arabic ق is usually said as a glottal stop (\').' } }, },

  // ── Food ───────────────────────────────────────────────────────────────────
  { id: 'ar_water', category: 'food', arabic: 'مَاء', transliteration: "maa'", meaning: 'water',
    dialects: { egy: { arabic: 'مَيَّة', transliteration: 'mayya' } }, },
  { id: 'ar_bread', category: 'food', arabic: 'خُبْز', transliteration: 'khubz', meaning: 'bread',
    dialects: { egy: { arabic: 'عِيش', transliteration: '3eesh', note: 'Literally "life": bread is so basic that Egyptians call it عِيش.' } }, },
  { id: 'ar_coffee', category: 'food', arabic: 'قَهْوَة', transliteration: 'qahwa', meaning: 'coffee',
    dialects: { egy: { transliteration: 'ahwa', note: 'Same spelling as standard Arabic; Egyptians say the ق as a glottal stop.' } }, },
  { id: 'ar_tea', category: 'food', arabic: 'شَاي', transliteration: 'shaay', meaning: 'tea' },
  { id: 'ar_the_bill', category: 'food', arabic: 'الْحِسَاب', transliteration: 'al-Hisaab', meaning: 'the bill / the check', dialects: { egy: { transliteration: 'il-Hisaab' } } },

  // ── Places ─────────────────────────────────────────────────────────────────
  { id: 'ar_house', category: 'places', arabic: 'بَيْت', transliteration: 'bayt', meaning: 'house / home',
    dialects: { egy: { arabic: 'بِيت', transliteration: 'beet' } }, },
  { id: 'ar_market', category: 'places', arabic: 'سُوق', transliteration: 'sooq', meaning: 'market',
    note: 'The same word Amharic borrowed as ሱቅ (suq), "shop".' },
  { id: 'ar_mosque', category: 'places', arabic: 'مَسْجِد', transliteration: 'masjid', meaning: 'mosque',
    dialects: { egy: { transliteration: 'masgid', note: 'In Egyptian Arabic ج is said as a hard "g". Egyptians also often say جَامِع (gaami3).' } }, },

  // ── Language ───────────────────────────────────────────────────────────────
  { id: 'ar_speak_english', category: 'language', arabic: 'هَلْ تَتَكَلَّمُ الْإِنْجِلِيزِيَّة', transliteration: 'hal tatakallamu l-injileeziyya', meaning: 'do you speak English?' ,
    formal: true, note: 'In conversation: Levant "btiHki ingleezi?", Egypt "bititkallim ingleezi?", Gulf "titkallam ingleezi?".',
    dialects: { egy: { arabic: 'بِتِتْكَلِّم إِنْجِلِيزِي', transliteration: 'bititkallim ingileezi', note: 'To a woman: بِتِتْكَلِّمِي (bititkallimi). Note the Egyptian hard "g" in ingileezi.' } }, },
  { id: 'ar_arabic_language', category: 'language', arabic: 'الْعَرَبِيَّة', transliteration: 'al-3arabiyya', meaning: 'Arabic (the language)',
    dialects: { egy: { arabic: 'الْعَرَبِي', transliteration: 'il-3arabi' } }, },

  // ── Culture ────────────────────────────────────────────────────────────────
  { id: 'ar_inshallah', category: 'culture', arabic: 'إِنْ شَاءَ اللَّه', transliteration: "in shaa' allaah", meaning: 'God willing',
    note: 'Used constantly for anything in the future, from "see you tomorrow" to big plans.' },
  { id: 'ar_mashallah', category: 'culture', arabic: 'مَا شَاءَ اللَّه', transliteration: "maa shaa' allaah", meaning: 'what God has willed (said in admiration)' },
  { id: 'ar_bismillah', category: 'culture', arabic: 'بِسْمِ اللَّه', transliteration: 'bismillaah', meaning: 'in the name of God',
    note: 'Said before starting something: eating, travelling, beginning work.' },
  { id: 'ar_astaghfirullah', category: 'culture', arabic: 'أَسْتَغْفِرُ اللَّه', transliteration: 'astaghfiru llaah', meaning: "I seek God's forgiveness",
    note: 'Said after doing or saying something wrong, on hearing something shocking or inappropriate, or to quietly decline a compliment. Usually run together as astaghfirullaah. The -u on أَسْتَغْفِرُ is kept because it\'s always pronounced in this fixed phrase.' },
  // ── Added 2026-12-18: Arabic versions of the general (not Ethiopia-specific) Amharic phrases ──
  { id: 'ar_congrats', category: 'greetings', arabic: 'مَبْرُوك', transliteration: 'mabrook', meaning: 'congratulations', note: 'The usual reply is اللَّه يُبَارِك فِيك (allaah yubaarik feek), "God bless you".' },
  { id: 'ar_where_from', category: 'greetings', arabic: 'مِنْ أَيْنَ أَنْتَ', transliteration: 'min ayna anta', meaning: 'where are you from?', formal: true, note: 'To a woman: مِنْ أَيْنَ أَنْتِ (min ayna anti).', dialects: { egy: { arabic: 'إِنْتَ مِنِين', transliteration: 'inta mineen', note: 'To a woman: إِنْتِي مِنِين (inti mineen).' } } },
  { id: 'ar_from_america', category: 'greetings', arabic: 'أَنَا مِنْ أَمْرِيكَا', transliteration: 'ana min amreeka', meaning: 'I\'m from America' },
  { id: 'ar_and_you', category: 'greetings', arabic: 'وَأَنْتَ', transliteration: 'wa anta', meaning: 'and you?', note: 'To a woman: وَأَنْتِ (wa anti).', dialects: { egy: { arabic: 'وِإِنْتَ', transliteration: 'w-inta', note: 'To a woman: وِإِنْتِي (w-inti).' } } },
  { id: 'ar_far', category: 'travel', arabic: 'بَعِيد', transliteration: 'ba3eed', meaning: 'far' },
  { id: 'ar_near', category: 'travel', arabic: 'قَرِيب', transliteration: 'qareeb', meaning: 'near / close', dialects: { egy: { transliteration: '\'areeb', note: 'Egyptians say ق as a glottal stop.' } } },
  { id: 'ar_phone', category: 'travel', arabic: 'هَاتِف', transliteration: 'haatif', meaning: 'phone', formal: true, note: 'In conversation: تِلِيفُون (teleefoon), or مُوبَايِل (mobaayil) for a mobile.', dialects: { egy: { arabic: 'مُوبَايِل', transliteration: 'mobaayil' } } },
  { id: 'ar_money', category: 'travel', arabic: 'مَال', transliteration: 'maal', meaning: 'money', formal: true, note: 'Also means wealth or funds. For cash specifically, standard Arabic also uses نُقُود (nuqood). In conversation: فُلُوس (filoos) in Egypt and the Levant.', dialects: { egy: { arabic: 'فُلُوس', transliteration: 'filoos' } } },
  { id: 'ar_i_dont_know', category: 'basics', arabic: 'لَا أَعْرِف', transliteration: 'laa a3rif', meaning: 'I don\'t know', formal: true, dialects: { egy: { arabic: 'مَعْرَفْش', transliteration: 'ma3rafsh' } } },
  { id: 'ar_lets_go', category: 'basics', arabic: 'يَلَّا', transliteration: 'yallaa', meaning: "let's go / come on", note: 'Said the same way across the whole Arab world. The formal standard-Arabic version, هَيَّا بِنَا (hayyaa binaa), is mostly seen in writing.' },
  { id: 'ar_beautiful', category: 'basics', arabic: 'جَمِيل', transliteration: 'jameel', meaning: 'beautiful', note: 'Describing a woman or a feminine noun: جَمِيلَة (jameela).', dialects: { egy: { transliteration: 'gameel', note: 'Egyptians say ج as a hard "g".' } } },
  { id: 'ar_very_good', category: 'basics', arabic: 'جَيِّد جِدًّا', transliteration: 'jayyid jiddan', meaning: 'very good', formal: true, dialects: { egy: { arabic: 'كُوَيِّس أَوِي', transliteration: 'kwayyis awi' } } },
  { id: 'ar_student', category: 'basics', arabic: 'طَالِب', transliteration: 'Taalib', meaning: 'student', note: 'A female student: طَالِبَة (Taaliba).' },
  { id: 'ar_family', category: 'basics', arabic: 'عَائِلَة', transliteration: '3aa\'ila', meaning: 'family', dialects: { egy: { arabic: 'عِيلَة', transliteration: '3eela' } } },
  { id: 'ar_now', category: 'basics', arabic: 'الْآن', transliteration: 'al-aan', meaning: 'now', formal: true, dialects: { egy: { arabic: 'دِلْوَقْتِي', transliteration: 'dilwa\'ti' } } },
  { id: 'ar_my_brother', category: 'basics', arabic: 'أَخِي', transliteration: 'akhee', meaning: 'my brother', note: 'Also used warmly for a friend, like "bro".', dialects: { egy: { arabic: 'أَخُويَا', transliteration: 'akhooya' } } },
  { id: 'ar_do_you_want', category: 'basics', arabic: 'هَلْ تُرِيد', transliteration: 'hal tureed', meaning: 'do you want …?', formal: true, note: 'To a woman: هَلْ تُرِيدِين (hal tureedeen).', dialects: { egy: { arabic: 'عَايِز', transliteration: '3aayiz', note: 'Said as a question. To a woman: عَايْزَة (3ayza).' } } },
  { id: 'ar_i_like', category: 'basics', arabic: 'أُحِبّ', transliteration: 'uHibb', meaning: 'I like / I love', dialects: { egy: { arabic: 'بَحِبّ', transliteration: 'baHibb' } } },
  { id: 'ar_restaurant', category: 'food', arabic: 'مَطْعَم', transliteration: 'maT3am', meaning: 'restaurant' },
  { id: 'ar_food', category: 'food', arabic: 'طَعَام', transliteration: 'Ta3aam', meaning: 'food', formal: true, dialects: { egy: { arabic: 'أَكْل', transliteration: 'akl' } } },
  { id: 'ar_maalesh', category: 'politeness', arabic: 'مَعْلِش', transliteration: 'ma3lesh', meaning: "never mind / it's okay / sorry",
    note: 'Used across most of the Arab world, like يَلَّا: to say sorry, to comfort someone, or to brush something off. In the Gulf it\'s often مَعْلِيش (ma3leesh). It comes from مَا عَلَيْهِ شَيْء, "there\'s nothing on it"; the formal version is لَا بَأْس (laa ba\'s).' },
  { id: 'ar_can_i', category: 'politeness', arabic: 'هَلْ يُمْكِنُنِي', transliteration: 'hal yumkinunee', meaning: 'can I …?', formal: true, dialects: { egy: { arabic: 'مُمْكِن', transliteration: 'mumkin', note: 'Just "possible?" as a question: مُمْكِن…؟' } } },
  { id: 'ar_little_arabic', category: 'language', arabic: 'أَتَكَلَّم الْعَرَبِيَّة قَلِيلًا', transliteration: 'atakallam al-3arabiyya qaleelan', meaning: 'I speak a little Arabic', dialects: { egy: { arabic: 'بَتْكَلِّم عَرَبِي شُوَيَّة', transliteration: 'batkallim 3arabi shwayya' } } },
  { id: 'ar_habibi', category: 'culture', arabic: 'حَبِيبِي', transliteration: 'Habeebee', meaning: 'my love / my dear', note: 'To a woman: حَبِيبَتِي (Habeebtee). Used warmly between friends and family too, not only couples.' },
  // ── Place names: 16 (Amharic has 11), mixing countries and cities so every
  //    dialect region is represented and the biggest heritage communities find theirs ──
  { id: 'ar_egypt', category: 'places', arabic: 'مِصْر', transliteration: 'miSr', meaning: 'Egypt', dialects: { egy: { transliteration: 'maSr' } } },
  { id: 'ar_saudi', category: 'places', arabic: 'السُّعُودِيَّة', transliteration: 'as-su3oodiyya', meaning: 'Saudi Arabia' },
  { id: 'ar_lebanon', category: 'places', arabic: 'لُبْنَان', transliteration: 'lubnaan', meaning: 'Lebanon' },
  { id: 'ar_iraq', category: 'places', arabic: 'الْعِرَاق', transliteration: 'al-3iraaq', meaning: 'Iraq' },
  { id: 'ar_sudan', category: 'places', arabic: 'السُّودَان', transliteration: 'as-soodaan', meaning: 'Sudan' },
  { id: 'ar_morocco', category: 'places', arabic: 'الْمَغْرِب', transliteration: 'al-maghrib', meaning: 'Morocco', note: 'Literally "the west" (where the sun sets).' },
  { id: 'ar_cairo', category: 'places', arabic: 'الْقَاهِرَة', transliteration: 'al-qaahira', meaning: 'Cairo', note: 'Literally "the victorious".', dialects: { egy: { transliteration: 'il-\'aahira' } } },
  { id: 'ar_beirut', category: 'places', arabic: 'بَيْرُوت', transliteration: 'bayroot', meaning: 'Beirut' },
  { id: 'ar_damascus', category: 'places', arabic: 'دِمَشْق', transliteration: 'dimashq', meaning: 'Damascus', note: 'Often just called الشَّام (ash-shaam).' },
  { id: 'ar_mecca', category: 'places', arabic: 'مَكَّة', transliteration: 'makka', meaning: 'Mecca' },
  { id: 'ar_dubai', category: 'places', arabic: 'دُبَيّ', transliteration: 'dubayy', meaning: 'Dubai' },
  { id: 'ar_syria', category: 'places', arabic: 'سُورِيَا', transliteration: 'sooriyaa', meaning: 'Syria' },
  { id: 'ar_jordan', category: 'places', arabic: 'الْأُرْدُنّ', transliteration: 'al-urdunn', meaning: 'Jordan' },
  { id: 'ar_palestine', category: 'places', arabic: 'فِلَسْطِين', transliteration: 'filasTeen', meaning: 'Palestine' },
  { id: 'ar_tunisia', category: 'places', arabic: 'تُونِس', transliteration: 'toonis', meaning: 'Tunisia / Tunis', note: 'The country and its capital city share the name.' },
  { id: 'ar_algeria', category: 'places', arabic: 'الْجَزَائِر', transliteration: "al-jazaa'ir", meaning: 'Algeria / Algiers', note: 'Literally "the islands". The country and its capital share the name.' },
  // ── Added 2026-12-18 (user's picks): everyday words shared across dialects, and celebrations/condolences ──
  { id: 'ar_tafaddal', category: 'politeness', arabic: 'تَفَضَّل', transliteration: 'tafaDDal', meaning: 'please / go ahead / come in / here you go', note: 'Said when offering something, inviting someone in, or letting them go first. To a woman: تَفَضَّلِي (tafaDDalee).', dialects: { egy: { arabic: 'اِتْفَضَّل', transliteration: 'itfaDDal', note: 'To a woman: اِتْفَضَّلِي (itfaDDali).' } } },
  { id: 'ar_khalas', category: 'basics', arabic: 'خَلَاص', transliteration: 'khalaaS', meaning: 'enough / done / okay, it\'s settled', note: 'Depending on tone: "that\'s it, we\'re done", "enough!", or "okay, settled".' },
  { id: 'ar_wallah', category: 'basics', arabic: 'وَاللَّه', transliteration: 'wallaah', meaning: 'really / I swear', note: 'Literally "by God". Used to stress that you mean something, or as a question, "really?"' },
  { id: 'ar_yaani', category: 'basics', arabic: 'يَعْنِي', transliteration: 'ya3nee', meaning: 'I mean / like / so-so', note: 'Literally "it means". The everyday filler word, like "I mean" or "like", and "so-so" when asked how something was.' },
  { id: 'ar_tayyib', category: 'basics', arabic: 'طَيِّب', transliteration: 'Tayyib', meaning: 'okay / alright', note: 'Also means "good" or "kind" when describing a person.' },
  { id: 'ar_ramadan_kareem', category: 'culture', arabic: 'رَمَضَان كَرِيم', transliteration: 'ramaDaan kareem', meaning: 'Ramadan greeting ("generous Ramadan")', note: 'The traditional reply is اللَّهُ أَكْرَم (allaahu akram), "God is more generous".' },
  { id: 'ar_eid_mubarak', category: 'culture', arabic: 'عِيد مُبَارَك', transliteration: '3eed mubaarak', meaning: 'Eid greeting ("blessed Eid")', note: 'Said for both Eids: after Ramadan, and at the end of Hajj.' },
  { id: 'ar_allah_yarhamuh', category: 'culture', arabic: 'اللَّه يَرْحَمُه', transliteration: 'allaah yarHamuh', meaning: 'may God have mercy on him', note: 'Said when mentioning someone who has died. For a woman: اللَّه يَرْحَمْهَا (allaah yarHamhaa).' },
  { id: 'ar_salamtak', category: 'culture', arabic: 'سَلَامْتَك', transliteration: 'salaamtak', meaning: 'get well soon', note: 'Literally "your safety". Said to someone who is ill or hurt. To a woman: سَلَامْتِك (salaamtik).' },
].map(p => ({
  ...p,
  language: 'arabic',
  ...(MORE_DIALECTS[p.id] ? { dialects: { ...(p.dialects || {}), ...MORE_DIALECTS[p.id] } } : {}),
}));
