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

export const ARABIC_PHRASES = [
  // ── Greetings ──────────────────────────────────────────────────────────────
  { id: 'ar_hello', category: 'greetings', arabic: 'مَرْحَبًا', transliteration: 'marHaban', meaning: 'hello' },
  { id: 'ar_salam', category: 'greetings', arabic: 'السَّلَامُ عَلَيْكُم', transliteration: 'as-salaamu 3alaykum', meaning: 'peace be upon you (hello)',
    note: 'The most common greeting across the Arab and Muslim world. The reply is وَعَلَيْكُمُ السَّلَام (wa 3alaykumu s-salaam).' },
  { id: 'ar_salam_reply', category: 'greetings', arabic: 'وَعَلَيْكُمُ السَّلَام', transliteration: 'wa 3alaykumu s-salaam', meaning: 'and upon you be peace (reply)' },
  { id: 'ar_good_morning', category: 'greetings', arabic: 'صَبَاح الْخَيْر', transliteration: 'SabaaH al-khayr', meaning: 'good morning',
    note: 'Literally "morning of goodness". The usual reply is صَبَاح النُّور (SabaaH an-noor), "morning of light".' },
  { id: 'ar_good_morning_reply', category: 'greetings', arabic: 'صَبَاح النُّور', transliteration: 'SabaaH an-noor', meaning: 'good morning (reply)' },
  { id: 'ar_good_evening', category: 'greetings', arabic: 'مَسَاء الْخَيْر', transliteration: "masaa' al-khayr", meaning: 'good evening' },
  { id: 'ar_goodbye', category: 'greetings', arabic: 'مَعَ السَّلَامَة', transliteration: 'ma3a s-salaama', meaning: 'goodbye',
    note: 'Literally "with safety". Said by the person staying to the person leaving, and often the other way round too.' },
  { id: 'ar_welcome', category: 'greetings', arabic: 'أَهْلًا وَسَهْلًا', transliteration: 'ahlan wa sahlan', meaning: 'welcome' },
  { id: 'ar_how_are_you', category: 'greetings', arabic: 'كَيْفَ حَالُك', transliteration: 'kayfa Haaluk', meaning: 'how are you?' },
  { id: 'ar_fine', category: 'greetings', arabic: 'بِخَيْر', transliteration: 'bikhayr', meaning: "fine / I'm well" },
  { id: 'ar_alhamdulillah', category: 'greetings', arabic: 'الْحَمْدُ لِلَّه', transliteration: 'al-Hamdu lillaah', meaning: 'praise be to God',
    note: 'The everyday answer to "how are you?", often on its own or after بِخَيْر (bikhayr).' },
  { id: 'ar_nice_to_meet', category: 'greetings', arabic: 'تَشَرَّفْنَا', transliteration: 'tasharrafnaa', meaning: 'nice to meet you' },

  // ── Politeness ─────────────────────────────────────────────────────────────
  { id: 'ar_thanks', category: 'politeness', arabic: 'شُكْرًا', transliteration: 'shukran', meaning: 'thank you' },
  { id: 'ar_thanks_a_lot', category: 'politeness', arabic: 'شُكْرًا جَزِيلًا', transliteration: 'shukran jazeelan', meaning: 'thank you very much' },
  { id: 'ar_youre_welcome', category: 'politeness', arabic: 'عَفْوًا', transliteration: '3afwan', meaning: "you're welcome / excuse me" },
  { id: 'ar_please', category: 'politeness', arabic: 'مِنْ فَضْلِك', transliteration: 'min faDlik', meaning: 'please' },
  { id: 'ar_sorry', category: 'politeness', arabic: 'آسِف', transliteration: 'aasif', meaning: 'sorry',
    note: 'This is the form a man uses. A woman says آسِفَة (aasifa).' },
  { id: 'ar_excuse_me', category: 'politeness', arabic: 'لَوْ سَمَحْت', transliteration: 'law samaHt', meaning: 'excuse me / if you would' },

  // ── Basics ─────────────────────────────────────────────────────────────────
  { id: 'ar_yes', category: 'basics', arabic: 'نَعَم', transliteration: 'na3am', meaning: 'yes' },
  { id: 'ar_no', category: 'basics', arabic: 'لَا', transliteration: 'laa', meaning: 'no' },
  { id: 'ar_okay', category: 'basics', arabic: 'حَسَنًا', transliteration: 'Hasanan', meaning: 'okay' },
  { id: 'ar_my_name_is', category: 'basics', arabic: 'اِسْمِي', transliteration: 'ismee', meaning: 'my name is …' },
  { id: 'ar_whats_your_name', category: 'basics', arabic: 'مَا اسْمُك', transliteration: 'maa ismuk', meaning: 'what is your name?' },
  { id: 'ar_i_dont_understand', category: 'basics', arabic: 'لَا أَفْهَم', transliteration: 'laa afham', meaning: "I don't understand" },
  { id: 'ar_what', category: 'basics', arabic: 'مَاذَا', transliteration: 'maadhaa', meaning: 'what?' },
  { id: 'ar_where', category: 'basics', arabic: 'أَيْن', transliteration: 'ayn', meaning: 'where?' },
  { id: 'ar_how_much', category: 'basics', arabic: 'بِكَم', transliteration: 'bikam', meaning: 'how much (does it cost)?' },
  { id: 'ar_i_want', category: 'basics', arabic: 'أُرِيد', transliteration: 'ureed', meaning: 'I want' },

  // ── Travel ─────────────────────────────────────────────────────────────────
  { id: 'ar_where_bathroom', category: 'travel', arabic: 'أَيْنَ الْحَمَّام', transliteration: 'ayna l-Hammaam', meaning: 'where is the bathroom?' },
  { id: 'ar_hotel', category: 'travel', arabic: 'فُنْدُق', transliteration: 'funduq', meaning: 'hotel' },
  { id: 'ar_airport', category: 'travel', arabic: 'مَطَار', transliteration: 'maTaar', meaning: 'airport' },
  { id: 'ar_right', category: 'travel', arabic: 'يَمِين', transliteration: 'yameen', meaning: 'right (direction)' },
  { id: 'ar_left', category: 'travel', arabic: 'يَسَار', transliteration: 'yasaar', meaning: 'left (direction)' },

  // ── Food ───────────────────────────────────────────────────────────────────
  { id: 'ar_water', category: 'food', arabic: 'مَاء', transliteration: "maa'", meaning: 'water' },
  { id: 'ar_bread', category: 'food', arabic: 'خُبْز', transliteration: 'khubz', meaning: 'bread' },
  { id: 'ar_coffee', category: 'food', arabic: 'قَهْوَة', transliteration: 'qahwa', meaning: 'coffee' },
  { id: 'ar_tea', category: 'food', arabic: 'شَاي', transliteration: 'shaay', meaning: 'tea' },
  { id: 'ar_delicious', category: 'food', arabic: 'لَذِيذ', transliteration: 'ladheedh', meaning: 'delicious' },
  { id: 'ar_the_bill', category: 'food', arabic: 'الْحِسَاب مِنْ فَضْلِك', transliteration: 'al-Hisaab min faDlik', meaning: 'the bill, please' },

  // ── Places ─────────────────────────────────────────────────────────────────
  { id: 'ar_house', category: 'places', arabic: 'بَيْت', transliteration: 'bayt', meaning: 'house / home' },
  { id: 'ar_market', category: 'places', arabic: 'سُوق', transliteration: 'sooq', meaning: 'market',
    note: 'The same word Amharic borrowed as ሱቅ (suq), "shop".' },
  { id: 'ar_school', category: 'places', arabic: 'مَدْرَسَة', transliteration: 'madrasa', meaning: 'school' },
  { id: 'ar_mosque', category: 'places', arabic: 'مَسْجِد', transliteration: 'masjid', meaning: 'mosque' },
  { id: 'ar_city', category: 'places', arabic: 'مَدِينَة', transliteration: 'madeena', meaning: 'city' },

  // ── Language ───────────────────────────────────────────────────────────────
  { id: 'ar_speak_english', category: 'language', arabic: 'هَلْ تَتَكَلَّمُ الْإِنْجِلِيزِيَّة', transliteration: 'hal tatakallamu l-injileeziyya', meaning: 'do you speak English?' },
  { id: 'ar_arabic_language', category: 'language', arabic: 'الْعَرَبِيَّة', transliteration: 'al-3arabiyya', meaning: 'Arabic (the language)' },

  // ── Culture ────────────────────────────────────────────────────────────────
  { id: 'ar_inshallah', category: 'culture', arabic: 'إِنْ شَاءَ اللَّه', transliteration: "in shaa' allaah", meaning: 'God willing',
    note: 'Used constantly for anything in the future, from "see you tomorrow" to big plans.' },
  { id: 'ar_mashallah', category: 'culture', arabic: 'مَا شَاءَ اللَّه', transliteration: "maa shaa' allaah", meaning: 'what God has willed (said in admiration)' },
  { id: 'ar_bismillah', category: 'culture', arabic: 'بِسْمِ اللَّه', transliteration: 'bismillaah', meaning: 'in the name of God',
    note: 'Said before starting something: eating, travelling, beginning work.' },
].map(p => ({ ...p, language: 'arabic' }));
