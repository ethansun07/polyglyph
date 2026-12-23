# Polyglyph — Project State

Read this first. It should always reflect current reality — update it in place
(don't leave stale entries) whenever something here changes. For a dated
narrative of how we got here, see LOG.md instead.

## What this is
A free web app for learning to read/write the Amharic Fidel script (not the
spoken language). React 18 + Vite frontend, Express + Postgres backend.
Solo-developed by the repo owner; Claude Code is a regular pair-programming
partner across sessions.

## Architecture
- **Frontend**: React 18 + Vite, no router (state-based page switching in
  `src/App.jsx`). Deployed on **Vercel** — auto-deploys on push to `main`.
- **Backend**: Express + `pg` (raw SQL, no ORM). Deployed on **Render**
  (`polyglyph-api-a74k`) — does **not** reliably auto-deploy; a manual
  redeploy from the Render dashboard is needed after almost every
  `server/`-touching push.
- **Database**: **Neon Postgres is production.** Local dev's `server/.env`
  used to point at a stale/legacy RDS instance; that RDS host started timing
  out entirely (`ETIMEDOUT`), breaking every DB-backed route locally, not
  just new ones, so it's now switched to plain local Postgres (`DB_HOST=localhost`,
  `DB_USER=ethansun`, no password, matching `.env.example`'s defaults). If
  local DB calls ever silently do nothing again, check `server/.env`'s
  `DB_HOST` first. No migration runner exists: `db/schema.sql` is the source
  of truth, written with idempotent `CREATE TABLE IF NOT EXISTS` + `ALTER
  TABLE ... ADD COLUMN IF NOT EXISTS` so it's always safe to re-run, but new
  columns/tables must be manually applied to **both** local Postgres
  (`psql amharic_fidel -f db/schema.sql`) and Neon (via console.neon.tech's
  SQL Editor), nothing does this automatically, and it's easy to update the
  file and forget to actually run it against either one (see LOG.md, this is
  exactly how the generated-sentences "bookmark doesn't work" bug happened).
- **Auth**: Firebase Authentication. Every visitor gets a real anonymous uid
  the instant the app loads (`signInAsGuest`); signing in with Google upgrades
  that same identity in place via `linkWithPopup`, falling back to
  `signInWithCredential` if that Google account already has separate history
  elsewhere (`auth/credential-already-in-use`). There is no separate
  "local guest data to merge" concept anymore — this replaced an earlier
  architecture that had a serious cross-account data leak bug (see LOG.md).

## LAUNCHED 2026-12-22: Arabic (beta) is on main (commit 1e8f4c5)
Pushed to main → Vercel. Arabic is labeled Beta in the script pickers;
Egyptian/Levantine/Gulf dialects beta, Iraqi/Sudanic/Maghrebi "coming soon",
Arabic Read "coming soon" behind its Level 6 lock.
**Backend migration DONE 2026-12-22** (schema run on Neon, Render redeployed at 244c1e0, live save/load verified for both scripts). Production DB is Neon (DATABASE_URL); the Render Postgres `polyglyph-db` is unused. Original steps, for reference:
1. Run db/schema.sql on Neon (idempotent; it migrates char_progress to a
   (uid, language, char_id) key and adds user_settings.highest_unlocked_levels).
2. Immediately redeploy the backend on Render (`polyglyph-api-a74k`): the new
   server/routes/progress.js needs the migrated schema, and the OLD server breaks
   after the migration (its ON CONFLICT targets the old key). Do 1 and 2 back to back.
Until both are done: Amharic progress saves normally (new frontend sends the same
fields); Arabic progress does NOT persist to the cloud and is lost on reload.

## Admin page split by script + feature usage tracking (2026-12-22, live)
- New `activity` table (uid, language, feature, day, count) in db/schema.sql; part of
  the same migration run. POST /api/activity counts one open; GET /api/activity/summary
  (admin only, excludes the admin's own account) gives per-feature users 7d/30d/all,
  opens, daily active users, active today/7d/30d.
- Client: src/utils/activity.js `useTrackActivity(feature, language)` (5s dedupe,
  waits for the guest sign-in). Fired from App.jsx (page, plus 'wordread' for drills)
  and from tabs: phrases:<mode>, write:<mode>, numbers:<tab>, read:<tab>.
- /api/users/all now returns per-script data: `chars` JSON keyed by language,
  phrases_/numbers_ amharic|arabic (by id prefix ar_ / ar-), writing_ids (classified
  client-side: Arabic row id prefix or aw_), reading_read, activity, last_active,
  highest_unlocked_level(s).
- AdminDashboard: Amharic | Arabic tabs, overview tiles, daily-active bar chart,
  feature table (tabs nested under pages), user/guest tables with Most used chips.
- Usage data only exists from the deploy onward. Requires the migrated schema
  (the /all query reads char_progress.language and the activity table).

## Arabic as a second script (history and details)
Mid-implementation, picking up across multiple sessions — see LOG.md
(2026-09-09) for how we got here (Tigrinya investigated and shelved for lack
of usable TTS, a brief detour considering Hindi/Devanagari that turned out to
be structurally wrong, landing on Arabic since the user reads it fluently and
can verify content quality themselves). Approved plan (still the reference
for the full remaining scope) is at
`~/.claude/plans/mutable-greeting-flame.md`: **v1 is alphabet-only**
(learning/writing/quiz/progress) — no Arabic phrases/numbers/reading content
yet, a global language toggle (not a duplicated nav), narrow `dir="rtl"` on
Arabic-text elements only, an Arabizi-style romanization (**changed 2026-12-18**
from DIN 31635: capitals for heavy letters ح H ص S ض D ط T ظ Z; th dh kh sh
gh j q; ع 3; ء '; long vowels doubled aa/oo/ee — chosen because heritage
speakers know it from texting; full rules in arabic.js's header comment).
**Note (2026-12-18):** that plan file no longer exists on disk; the decisions
recorded in this file are now the reference.

**Lessons 2 and 3 + the لا ligature (2026-12-22):** VOWEL_LESSONS now has three
entries. `long-vowels` after Level 2 (oo/ee, ay/aw, sukun, tanween note; 20
syllable items, lv_/sk_ ids) gates Level 3; `shadda-al` after Level 4 (shadda,
"al-" moon/sun letters, silent a; 16 word items with 2 choices each, sh_/al_
ids) gates Level 5. Later lessons are data-driven (`cards`, `items`, `samples`,
`unit`, `quizTitle`) and rendered by CardsTeachStep in VowelLesson.jsx; Short
vowels keeps its own TeachStep. Learners already past the gated level aren't
blocked (stored highest level), and their card says "Recommended" instead.
The lam row has a `ligature` box (LigatureNote.jsx) on Lesson and Learn cards.
All lesson items and examples (incl. the old sv_ syllables) now have Google
TTS mp3s at /audio/{rowId}_{order}.mp3, via find-missing-audio.js.
Still not covered (deliberately): dagger alif (هٰذَا), needed once Arabic Read exists.

**Short vowels: decided 2026-12-18, supersedes "reference-only" below.**
Short vowels become real taught + quizzed content, not reference-only,
because reading any vowelled word/phrase depends on them. Order:
1. **After Level 1** (ا ب ت ث): fatḥa, ḍamma, kasra — taught side by side
   with the long vowels ا و ي (short a vs long ā etc). Quizzed, e.g. "which
   sound is بُ?". Level 1's letters already make real words (بَاب, تَاب).
2. **After Level 2 or 3**: sukūn and shadda (مَكْتَب, أُمّ), once enough
   letters exist for good example words.
3. **Right before phrases**: tanwīn, only fatḥatān ـًا, as a short note —
   only appears in fixed words (شُكْرًا, أَيْضًا) since there are no case endings.

**Built (2026-12-18): step 1, the short-vowel lesson.** Not committed yet.
- Data: `SHORT_VOWELS`, `VOWEL_LESSONS`, `getVowelLessonSyllables()` in
  `arabic.js`, exposed via `scripts.js` (`VOWEL_LESSONS` etc. — Amharic has
  none). Steps 2-3 should be added as more `VOWEL_LESSONS` entries.
- Syllables = Level 1's ب ت ث × (a, u, i, ā) = 12, romanized from each row's
  own romanization (ث → tha, long ā → baa). Long oo/ee wait for و/ي (Level 7).
- `src/components/VowelLesson.jsx`: 4 teach cards (fatḥa, ḍamma, kasra,
  short-vs-long) → 10-question quiz whose choices are always the 4 versions
  of the *same* letter (tests the vowel, not the consonant) → done screen.
- **Gate (2026-12-18):** the vowel lesson must be *passed* (not mastered)
  before the next level unlocks: Arabic Level 1 → Short vowels → Level 2.
  Passed = ≥75% of syllables (9/12) with correct > wrong, derived from the
  `sv_` answers via `getVowelLessonResult` in progress.js (no new stored
  field). `isLevelUnlocked` = previous level's letters mastered
  (`isLevelLettersMastered`) AND any `getVowelLessonGate` passed; the
  "once unlocked stays unlocked" rule still wins, so users who already had
  Arabic Level 2 keep it. The vowel quiz now asks all 12 syllables per run,
  so one good run can pass. Card shows "x/9 to pass" / "Passed ✓"; locked
  Level 2 says "Pass Short vowels to unlock."
- Dashboard: `VowelLessonCard` renders after the level named by
  `afterLevel` and opens once that level's letters are mastered.
  App routes it as `handleLevelAction('vowels', lessonId)` → page `'vowels'`.
- Answers go through normal `recordAnswer` under `sv_`-prefixed ids in the
  `arabicChars` bucket, so they persist/sync with no schema change and never
  count toward alphabet stats (those only read `getAllChars()` ids).
- **Isolated vs connected shapes (2026-12-18):** the Arabic Level 1 lesson
  now opens with `FormsIntroStep` (LessonMode.jsx, data `FORMS_INTRO`
  in arabic.js — Amharic has its own in fidel.js: ለ's 7 orders, ሎሚ, ላም): ب's 4 shapes labeled, then ثبت (initial+medial+final) and
  باب (alif breaks the join → isolated ب). Glyphs come from ARABIC_ROWS by
  [rowId, order], not retyped. Every Arabic letter card also shows an
  "Isolated form"/"Initial form"/... chip (`script.showFormLabel`; Amharic
  shows "4th order" etc).
- **Non-connectors (2026-12-18):** the باب intro card is now "Letters that
  don't connect" and lists all six (ا د ذ ر ز و, only ا marked as known).
  Arabic letter cards (Lesson + Learn) show a "Non-connector" tag via
  `isNonConnector(row)` in arabic.js, derived from the data (has a final form,
  no initial form), so it also covers أ إ آ ؤ but not standalone ء.
  `--ui-font` now falls back to Noto Naskh Arabic / Noto Sans Ethiopic so
  Arabic/Fidel inside English text renders at a readable size.
- **Break it apart (2026-12-18), connected reading for Arabic:** new final
  lesson step (`BreakApart.jsx`) on any Arabic level with words: a joined,
  unvowelled word is shown and the learner taps its letters in order from
  standalone-shape tiles. Each letter is its own <span> padded with ZWJ
  (U+200D) on its joining sides, so the word still renders joined but single
  letters can be colored/underlined. `splitWord()` in arabic.js derives the
  letters + joins (a letter joins forward only if it has an initial form).
  Words: `BREAK_APART_WORDS[1]` (باب ثابت ثبت تاب بات بث, needs user review),
  other levels reuse `ARABIC_LEVEL_WORDS` with harakat stripped (every level
  has words now).
  **Also in the Arabic Quiz tab:** ~1 in 4 questions is a Break-it-apart word
  (`WORD_QUESTION_SHARE` in QuizMode.jsx) from the quizzed levels that have
  words; it counts as one of the 20 questions. **Counts toward mastery** (in
  both lesson and quiz): each letter found records an answer for its exact
  joined shape (`splitWord` part.charId, e.g. tha_2), correct only if found on
  the first tap. Word questions follow the quiz mode (2026-12-18): Forward =
  see the joined word, tap its letters; Audio = hear it (`BreakApartWord
  listen`), tap the letters heard, word revealed at the end. Listening uses
  only the vowelled LEVEL_WORDS (`getListenWords`), never the unvowelled
  Break-apart list. Those per-letter log entries are `letterOnly` (excluded from
  the score, included in the summary's mastery lists); the word entry is `isWord`.
- **Phrase audio (2026-12-21):** all 88 Arabic phrases + the 2 new Amharic ones
  (beqa, iwnet) recorded with Google TTS (ar-XA / am-ET) via
  generate-missing-audio.js, key from server/.env. The 12 old Arabic recordings
  (pre-rewrite wording, case endings) were deleted and regenerated; Arabic text
  went through pausalForm (no case endings). Then all 96 Arabic words (the 16
  old ones re-recorded without case endings) and the ة ى letter sounds:
  find-missing-audio.js now reports 0 missing for both scripts.
- **Final Test is a capstone (2026-12-21), both scripts:** locked until every
  phrase is unlocked (`testUnlocked = pool.length === ps.phrases.length`, i.e.
  Level 7), then 30 questions sampled from all phrases; passing shows a
  "Phrase course complete!" box. It unlocks nothing (Read has its own level
  gate). Why: available-from-the-start it covered only the few unlocked phrases,
  so it was easy to pass early and "Final" was a misnomer; gating Read on that
  would have been a loophole. Affects the live Amharic site once merged.
- **Read tab lock per script (2026-12-18):** `READ_MIN_LEVEL` in scripts.js
  (Amharic 6, Arabic 6: briefly 7 while ع was in Level 7; with ع in Level 5
  every common letter is in by Level 6); `isReadModeUnlocked(progress, language)`. Arabic has no reading
  content (`hasReadContent: false`), so its Read tab shows ReadPlaceholder.jsx:
  locked below Level 7, "coming soon" after, instead of Amharic passages.
  **Numbers tab per script (2026-12-18):** Arabic gets ArabicNumbers.jsx (data
  in arabicNumbers.js): Learn = digits ٠–٩ with MSA words + audio, tens, 100,
  1000, and notes that numbers run left to right and the Maghreb uses 0-9;
  Quiz = 20 read-the-number questions both directions, wrong answers include
  reversed digits and look-alikes (٤/٦, ٧/٨, ٢/٣). Digit mastery keys `ar-0`..`ar-9`
  in number progress (no clash with Ethiopic keys). Nav icon ١ in Arabic.
  Gotcha: a space-separated list of Arabic digits displays reversed (bidi rule
  N1 treats the spaces as RTL), so the digit list is rendered as separate spans.
- **Right-to-left cues (2026-12-18):** the Arabic Level 1 intro opens with a
  "Right to left" card (`FORMS_INTRO.directionCard`: باب with letters numbered
  1-2-3 from the right), so the intro is 4 cards. Writing: the word quiz says
  "Write this word right to left", Copy notes it, and the canvas shows a faint
  "← start here" at the right edge (`DrawingCanvas rtl`).
- **Arabic word writing (2026-12-18):** Write mode has the same tabs for both
  scripts, Copy / Quiz / Progress. For Arabic, Copy = single letters (learn a
  shape) and Quiz = writing whole joined words; there's no single-letter quiz
  for Arabic. `WordWritingMode` in
  WritingPractice.jsx: write a whole joined word from meaning + romanization
  + audio on a wide canvas (`DrawingCanvas wide`), optional "Show the letters"
  hint (splitWord), reveal, self-grade (wrong/almost/correct). 8 words per
  session from `LEVEL_WORDS` of unlocked levels; results stored in writing
  progress under word ids (aw_...), no server change (writing_progress is keyed
  by arbitrary TEXT ids). Amharic Write unchanged (Copy/Quiz/Progress).
  Words and letters are linked: Correct on a word also credits each shape in
  it (splitWord charIds, e.g. ba_2 ya_3 ta_4); after Almost/Wrong the learner
  taps "which letters were off" (those → wrong, rest → correct; Skip → none).
  Sessions order words by `wordNeed` (word weight + weakest shape's weight).
  The Letters tab shows "Used in:" up to 3 words containing that exact shape.
  **Quiz mix (2026-12-18, final):** `buildWritingSession` in
  src/utils/writingSession.js: 8 items = 4 real words (recall/spelling, weakest
  first; fewer if a level lacks words) + 4 generated "Join these letters"
  items, alternating. Each join is a made-up string (`makeJoinItem`) built so
  one target shape lands in its position per the joining rules (isolated =
  after a non-connector, or a non-connector at the start); targets = unmastered
  first, then shapes no real word contains, then weakest. Prompt shows the
  separate letters (one right answer, unlike prompting a made-up word by
  sound). Every shape in either kind gets credit; all 104 core shapes are
  generatable at their own level. Replaced the earlier single-shape questions
  (isolated forms are now practised in context, not alone).
- **Collapsible forms box removed from Lesson mode (2026-12-18)** — the
  Level 1 intro replaced it. Lessons at Level 2+ show a small link (e.g.
  "How Fidel works") that reopens the intro on top of the letter cards;
  IntroStep stays mounted underneath so the learner returns to the same
  letter. Learn mode keeps the collapsible box as reference.
- **Same-answer fix (2026-12-18):** every Arabic positional form shares one
  romanization, which broke 4 places. `quiz.js` now has `sameAnswer(a,b)` and
  `pickDistinctSounds(chars,n)`; `soundsLike` only counts *different-row*
  matches (so Arabic forms aren't treated as ambiguous). Fixed: Lesson
  matching batches + MatchingGame (never two "th" cards), Lesson AudioStep
  and `buildReverseChoices` distractors (never another form of the right
  letter; Arabic audio quiz questions were previously never asked), and
  RowDrill (Arabic rows drill Isolated/Initial/Medial/Final instead of 4
  identical "b" buttons). Amharic: same behavior, except audio distractors
  can no longer be a different-row sound-alike (ሐ when the answer is ሀ).
- Audio: no MP3s for syllables yet — falls back to browser ar-SA TTS. Could
  be generated later via the usual audio pipeline (paths `/audio/sv_{row}_{a|u|i|aa}.mp3`).

**Arabic phrases: BUILT 2026-12-18 (shared Phrases page).** `CommonPhrases.jsx`
is now script-generic: it reads `getScript(language).PHRASE_SET` (defined in
scripts.js: phrases with `text` + `requiredLevel`, categories, `variants`,
`normalize`, `scoreKey`, `testPassed`, vowel toggle). `ArabicFlashcards.jsx`
was deleted. Arabic: 88 phrases in `arabicPhrases.js` (Amharic also 88 now: በቃ and እውነት
added 2026-12-18 for parity, tagged by their last letter's level, 2 and 4) (NEEDS USER REVIEW). User trimmed it
to ~Amharic's size, then added everyday words shared across dialects (تَفَضَّل
خَلَاص وَاللَّه يَعْنِي طَيِّب) and celebration/condolence phrases. Covers every
general Amharic phrase (Ethiopia-specific ones skipped). 16 place names (user:
"a few more than Amharic's 11"): Egypt, Cairo, Lebanon, Beirut, Syria, Damascus,
Jordan, Palestine, Saudi Arabia, Dubai, Mecca, Iraq, Sudan, Morocco, Algeria,
Tunisia. User removed
left/right, delicious, maybe, excuse me, okay; let's go is يَلَّا, not هَيَّا بِنَا.
all 4 modes. `requiredLevel` is computed from the letters
(`getTextLevel` in arabic.js; ة/ى count as ت+ه / ي+ا until taught). Arabic
high scores live in the same JSON maps under `arabic:` keys (no schema
change); Arabic "passed" is derived from those (≥85%), the
`phrase_test_passed` column stays Amharic's. Type mode ignores harakat and
accepts ا for أ إ آ; has an Arabic (101) keyboard guide. Vowel toggle is a
per-device localStorage pref (`phrases_show_vowels`).
**Dialects (2026-12-18), final shape:** phrases are always MSA. A per-device
"Your dialect" choice (`src/utils/dialect.js`, on the Phrases page and in
Settings when Arabic is active) adds a written "In Egyptian: إِزَّيَّك (izzayyak)"
line under phrases that dialect says differently (`dialects` field in
arabicPhrases.js). No dialect audio, not quizzed. Tried first: full per-dialect
phrase sets with generated audio (edge-tts / Microsoft voices); dropped because
the voices were "a little off" (e.g. ج not said as Egyptian g) and nobody on
hand is fully native to verify. Egyptian text exists (31 phrases, first-pass
checked by the user, who says their Egyptian isn't perfect); Levantine/Gulf/
Maghrebi not written; every dialect needs a native reviewer. Stiff MSA phrases
are `formal` (badge + dialect equivalents by region in their notes).
The dialect is asked once right after picking Arabic in the first-run
LanguagePicker (with Skip), and also drives `dialectNotes` on letter rows
(arabic.js): Egyptian notes on ج ق ث ذ ظ show on Lesson/Learn letter cards.
**Dialect tree (2026-12-21; trimmed 2026-12-22):** only Maghrebi (ma dz tn ly
mr) has a country step, since its countries really differ. Egyptian, Levantine,
Gulf, Iraqi and Sudanic (Sudan + Chad, both flags) are single choices (Levantine/Gulf
countries differ only in a word here and there; the user felt per-country was too
much). Country differences inside Lev/Gulf are `also: [{ where, arabic,
transliteration, note }]` lines on the group entry, shown under it and accepted
in Type mode. Old saved country ids (lb, sa, …) map to their group in
loadDialect (FORMER_COUNTRIES). The saved choice is a country or single id. Content can be keyed by group id and is
inherited by its countries, with country ids only for differences
(`dialectEntry` in src/utils/dialect.js; used by phrase lines, Type answers and
letter notes). Shared DialectPicker.jsx (Settings + Phrases: group pill opens a
"Which country?" row); first-run picker has a country step with Back.
**Levantine + Gulf written (2026-12-21, BETA):** `MORE_DIALECTS` in
arabicPhrases.js (merged into each phrase's `dialects`): group-level `lev` (39
phrases) and `gulf` (35), with `also` lines (Palestine, Jordan: hassa, ba'dar;
Saudi: kayf Haalak, wish ismak, wish, abgha, tabgha, marra zayn). Letter notes: lev on ق ج ث
ذ ظ, gulf on ق ج ك. `beta: true` on egy/lev/gulf (countries inherit) → "beta" tag
in pickers until a native speaker of each reviews. Iraqi/Sudanic/Maghrebi still
"coming soon" (need reviewers; Maghrebi countries differ a lot).
Older note: dialect options (each with flags + full country list): Egyptian, Levantine,
Gulf (incl. Bahrain, Oman, Yemen), Iraqi, Sudanic (Sudan + Chad), Maghrebi (incl. Libya,
Mauritania), plus "Just Standard Arabic" / "My dialect isn't listed" (both
= no notes). Iraqi and Sudanese are separate because folding them in would
give wrong letter notes. All are offered (with flags); ones without notes yet are
labeled "notes coming soon" / "soon" (`ready` flag in PHRASE_SET.dialects).
**Fixed 2026-12-18:** the chosen script was forgotten on reload, because the
cloud load replaced local settings wholesale and the server only stores the
audio settings. App.jsx now merges local settings under cloud ones. Settings
still don't sync across devices (would need a server-side settings column).
Extra letters (پ ڤ چ گ ڨ) deliberately NOT taught: regional (Morocco, Iraq,
Gulf), rare in Egypt/MSA.
Phrase unlocks (new per level, 99 phrases, final 2026-12-18 order):
0/4/11/21/29/20/14. Before the hamza/ع adjustment it was 0/7/4/16/17/27/53:
hamza letters alone held back 24 phrases and ع 15.
Word-drill words (`arabicLevelWords.js`) are also level-computed, a flat list
grouped by `getTextLevel`: 15/20/20/10/11/10/10 by level (96 total; Levels
1-3 raised so a 10-word drill is a random sample, not the whole list), each
using its level's new letters. These feed the word drill, Break it apart
(fallback), and the Arabic writing quiz. NEEDS USER REVIEW.
Original decisions:
- MSA only, no dialect.
- Fully vowelled by default, with a "Show short vowels" toggle that strips
  U+064B–U+0652 at render time. Each phrase is stored once, fully vowelled.
- No case endings (iʿrāb): كِتَاب not كِتَابٌ; romanization matches (kitāb,
  not kitābun).

**Done so far:**
- `src/data/fidel.js` generalized: `FIDEL_ROWS` rows now hold a variable-length
  `forms: [{order, char, romanization}]` array instead of fixed-7-slot
  `chars`/`romanizations` arrays (labiovelar rows just omit orders 1-2 now
  instead of padding with `null`). Verified byte-identical output (231 core +
  27 extended = 258 chars, same ids) so existing users' saved progress/audio
  paths are unaffected. `VOWEL_ORDERS` unchanged.
- `src/data/arabic.js` (new): 28 base letters with positional forms
  (Isolated/Initial/Medial/Final, 2 forms for the 6 non-connectors ا د ذ ر ز
  و), grouped into 7 `LEVELS`. **Level order changed 2026-12-18** to the Alif
  Baa textbook's sequence with common letters moved up, then adjusted the same
  day to spread phrases out: 1 ا ب ت ث ن · 2 و ي ل م ه ة · 3 ج ح خ ء أ إ آ ·
  4 د ذ ر ز ك · 5 س ش ع غ · 6 ف ق ى ؤ ئ · 7 ط ظ ص ض (ؤ ئ core in L6 since 2026-12-22, were optional in L7; ك moved
  from 6 to 4 because 13 phrases waited only on it). The common
  hamza letters are core (not extended) since 2026-12-18; ؤ ئ too since 2026-12-22 (Level 6). Arabic has NO extended rows now: hasExtended false, Settings hides the Extended toggle for Arabic, EXTENDED_INFO null. Phrases per level now 0/6/9/18/25/19/11.
  Rationale + Alif Baa mapping in the LEVELS comment in arabic.js. **ة (taMarbuta)
  and ى (alifMaqsura) added as real rows** (2 forms each, `wordFinalOnly`,
  romanized a / aa, tagged "End of a word only" instead of non-connector).
  Also has 6 hamza-seat rows (ء أ إ ؤ ئ آ) and `alifMaddah`, tagged
  `extended: true` and gated the same way Amharic's archaic/labiovelar rows
  are (Settings → Extended characters) — hamza's seat depends on
  surrounding short vowels, genuinely irregular, so taught after the core
  28. Plus `DIACRITICS` (fatḥa/ḍamma/kasra/sukūn/shadda/tanwīn) as
  reference-only content (not part of the quiz/mastery flow — real printed
  Arabic usually omits them, same role `PUNCTUATION` plays for Amharic).
  **Superseded 2026-12-18:** short vowels are now taught + quizzed (see
  "Short vowels" above); `DIACRITICS` is the data to build that on.
  Presentation-form glyphs were generated via Python's
  `unicodedata.lookup('ARABIC LETTER ... FORM')`, never hand-typed, to avoid
  codepoint mistakes. **Not yet reviewed by the user for accuracy** — they
  read Arabic fluently, do this before calling the content done.
- `src/data/scripts.js` (new): registry mapping `language → {LEVELS, ROWS,
  FORM_META, FORMS_EXPLAINER, REFERENCE, hasExtended, dir, font,
  getLevelRows/getLevelChars/getAllChars/getRowById/...}` for `amharic` and
  `arabic`. Components should resolve data through `getScript(language)`
  here, not import `fidel.js`/`arabic.js` directly.
- Language switch lives in the **header** (`.header-lang` in `App.jsx`,
  next to the streak/sign-in), not Settings — a dropdown listing
  `Object.values(SCRIPTS)`, so it scales to any number of registered
  scripts without UI changes, not just a 2-way toggle. It briefly lived in
  Settings first; moved on request since a "settings" page felt like the
  wrong place for something used every session, not a one-time preference.
- **First-run script picker** (`src/components/LanguagePicker.jsx`): a
  full-screen modal shown once, only to accounts with zero existing
  progress and no `activeLanguage` chosen yet — real card-per-script UI
  (flag + label, pulled from a new `flag` field on each `SCRIPTS` entry —
  🇪🇹/🇸🇦 — so a future 3rd script just needs its own `flag` added there,
  no component changes), not a silent default.
  Gating logic lives in `App.jsx`'s `onAuthChange` handler: shows only when
  `!loaded.settings?.activeLanguage && !hasAnyProgress` (chars empty,
  `highestUnlockedLevel` unset/1, `phraseTestPassed` falsy) — existing
  pre-Arabic users also have no `activeLanguage` set, but their real
  progress correctly rules the picker out for them; only a genuinely fresh
  guest/account sees it. `makeDefaultProgress()` in `progress.js`
  deliberately no longer pre-sets `settings.activeLanguage` at all (used to
  eagerly default it to `DEFAULT_LANGUAGE`) — its *absence* is now exactly
  the signal this feature depends on. Picking a script (including
  re-picking via the header dropdown afterward) reuses the same
  `setLanguage()`/`handleProgressUpdate` path either way.
- Fixed a real cascading breakage from the `fidel.js` refactor above: every
  place still reading the old `row.chars`/`row.romanizations` shape crashed.
  `Dashboard.jsx` (module-top-level, crashed on every single page load,
  this was the "completely blank" bug) and `LevelCard.jsx` (render-time,
  crashed anytime a level card rendered — i.e. also on every Dashboard
  visit) are why the whole app went blank; `FullChart.jsx`,
  `WritingPractice.jsx`'s chart modal, `LessonMode.jsx`'s `IntroStep`, and
  `LearnMode.jsx` were also broken (crash on navigating to those specific
  screens) and are now fixed too. All six confirmed fixed, build passes.
- **Language switch is now fully wired end-to-end for Learn, Quiz, Write
  (Copy/Quiz/Progress sub-modes), and Lesson mode** — verified live in a
  headless-browser smoke test (Playwright, since `chromium-cli` wasn't
  available in this environment): switching to Arabic in Settings and
  visiting each mode renders real Arabic rows/forms/romanization, quiz
  choices are drawn from the Arabic pool, writing practice's canvas +
  chart work, and switching back to Amharic is a clean regression (byte-for-byte
  same UI as before this session, screenshotted both ways).
  - `src/utils/progress.js`: every char/level function (`getCharState`,
    `recordAnswer`, `isCharMastered`, `isLevelUnlocked`,
    `getHighestUnlockedLevel`, `getUnlockedLevels`, `getLevelProgress`,
    `getTotalStats`) now takes a `language = DEFAULT_LANGUAGE` param and
    resolves level/char data via `getScript(language)` instead of importing
    `fidel.js` directly. Storage-field naming is **generic, not a
    per-language ternary**: `getLangCharsField`/`getLangHighestField`
    return the bare legacy names (`chars`/`highestUnlockedLevel`) only for
    whatever `DEFAULT_LANGUAGE` is (currently `'amharic'`, for backward
    compat with existing saved progress), and derive `` `${language}Chars` ``
    / `` `${language}HighestUnlockedLevel` `` for every other script —
    adding a 3rd/4th script needs zero edits to these two functions.
    `makeDefaultProgress()` correspondingly does **not** pre-seed a bucket
    per non-default script (e.g. no `arabicChars: {}`) — `getCharState`
    already falls back to `{}` for any missing field, so nothing needs
    updating there either when a script is added.
    `isLevel7Mastered`/`isReadModeUnlocked`/`READ_MODE_MIN_LEVEL`, and every
    Dashboard-tree call site (`Dashboard.jsx`, `LevelCard.jsx`,
    `FullChart.jsx`, `CommonPhrases.jsx`, `SentenceReader.jsx`'s
    `LockedScreen`), now pass `'amharic'` **explicitly** rather than riding
    the default param — that content is genuinely Amharic-only regardless
    of what the fallback fabric decides is "default," so it shouldn't
    silently follow if `DEFAULT_LANGUAGE` ever changed.
  - `src/utils/quiz.js`'s `SOUND_GROUPS` mechanism needed **no changes** —
    `soundsLike()`'s same-romanization check already treats Arabic's
    positional forms (all 4 shapes of one letter share one romanization)
    as "sounds the same," which is exactly correct behavior, so
    `buildReverseChoices`/`pickReverseChar` already skip fair-question
    generation for them without any Arabic-specific data needed.
  - `unambiguousChars()` in `WritingPractice.jsx` fixed as planned: dedupes
    by romanization (keeping the lowest-`order`/Isolated representative)
    instead of dropping every colliding character — a strict improvement
    for Amharic's existing sound-alike rows too, not just Arabic.
  - `LearnMode.jsx`, `LessonMode.jsx` (`IntroStep`/`QuizStep`/`AudioStep`/
    `MatchStep`), `QuizMode.jsx`, `WritingPractice.jsx` (`CopyMode`/
    `WritingQuizMode`/`WritingProgressGrid`), `SessionSummary.jsx`, and
    `MatchingGame.jsx` all now resolve data through `getScript(language)`
    (via `src/data/scripts.js`) instead of importing `fidel.js` directly,
    and accept a `language`/`script` prop threaded down from `App.jsx`.
    `App.jsx` reads `progress.settings?.activeLanguage`, passes it to
    each mode, and keys each mode component on
    `` `${activeLanguage}-${level}` `` so switching language fully remounts
    (resets in-component state like selected row/level) rather than
    trying to patch state in place. `handleProgressUpdate` branches on the
    answer's language: it always persists the right per-language
    highest-level field, but the word-drill-triggering logic below that
    (`LEVEL_WORDS`, `prevHighestLevel` ref, `pendingDrillLevel`) now
    early-returns for any non-Amharic language, since that machinery is
    Amharic vocabulary content with no Arabic equivalent yet.
  - Narrow RTL + font: `.lang-arabic` in `App.css` overrides the
    `--fidel-font` CSS variable (already the single choke point for all
    Fidel/Arabic glyph rendering — see "Where to look" below), applied via
    a `lang-${language}` class on each mode's outer `.page` div. Actual
    Arabic glyph-bearing elements (`char-card`, `wq-answer-char`,
    `chart-cell-char`, quiz choices, `MatchingGame` cards, etc.) also got
    `dir={script.dir}` individually rather than relying on inheritance
    alone. `Noto Naskh Arabic` added to `index.html`'s existing Google
    Fonts `<link>` alongside `Noto Sans Ethiopic`. `MatchingGame.jsx`'s
    hardcoded `mg-amharic` CSS class renamed to script-neutral `mg-script`
    (same rule, `--fidel-font`-driven, just no longer mis-named for a
    component that now renders either script).
  - The full-alphabet chart (`FullChart.jsx`/`ChartModal.jsx`, both the
    dedicated "Chart" nav page and the in-quiz "Chart peek" button) is now
    fully language-aware — see below, no longer Amharic-only.

**Known gaps / not done yet** (real limitations to know about, not silent):
- **Arabic character audio — user still needs to spot-check pronunciation
  quality.** All 113 Arabic character audio files now exist (generated this
  session, see below) and are wired up correctly, but Claude can't actually
  hear them — worth listening to a handful (especially the hamza-seat rows)
  before considering the content itself done, same spirit as the
  `arabic.js` data review below.
- **`src/data/arabic.js`'s content is still not fully reviewed by the user
  for accuracy** — spot-checking is turning up real bugs (see the alif-final-
  form fix below), so this is a genuinely productive thing to keep doing,
  not just a formality. Still the thing to do before calling the Arabic
  content itself (not just the plumbing) done.
- **`arabicLevelWords.js`/`arabicPhrases.js` are Claude-drafted content in a
  language Claude doesn't speak natively — same review caveat as the
  alphabet data, arguably more important here** since real words/phrases
  are much easier to get subtly wrong than a fixed 28-letter alphabet.
  Worth the user's review before treating this content as more than a
  technical proof that the feature works.
- Read Practice and Common-Phrases-style Flashcards are **no longer**
  Amharic-only (see below) — Arabic has a small starter batch of each
  (Levels 2-3 word-drill content, ~12 phrases). Numbers and Read mode
  (long-form sentences/dialogues/stories) remain entirely Amharic-only,
  out of scope for now. **Dashboard itself is no longer Amharic-only either**
  (see further below) — it's fully language-aware, and its per-level
  "Continue Lesson" CTA is what actually resolved the "Lesson mode has no
  entry point" gap noted in earlier sessions: Dashboard computes
  `highestUnlocked`/stats via the active `language`, so the
  `onLevelAction('lesson', highestUnlocked)` call it fires flows straight
  into `LessonMode` with the right script already, no dedicated fix needed.

**Dashboard made language-aware** (`src/components/Dashboard.jsx`,
`src/components/LevelCard.jsx`): both now accept a `language` prop (from
`App.jsx`'s `activeLanguage`, same as every other mode) and resolve
`getScript(language)` instead of hardcoding `fidel.js`/`'amharic'` — stats,
highest-unlocked level, the level-cards list, and each card's rows/glyphs/
progress-thresholds all switch to Arabic's data and mastery state when
Arabic is active, verified live via Playwright (levels, row-sample glyphs,
locked-level hints, and the Lesson/Learn/Quiz per-level buttons all correct
for Arabic; switched back to Amharic and confirmed byte-for-byte the same
UI as before). The **Quick Start** row and each level card's **"Read"**
button (word-drill triggers) are hidden when a non-Amharic script is active
rather than made to work — they point at Amharic-only content
(`LEVEL_WORDS`) with no Arabic equivalent yet, so hiding was more honest
than showing a button to nothing. Hero subtitle copy changed from the
fixed "Learn the Ethiopian script..." to "Learn the {script.shortLabel}
script..." (uses each `SCRIPTS` entry's new `shortLabel`), and the footer's
character-count line is now derived from `script.ROWS` generically (a small
`isExtendedRow()` helper normalizes fidel.js's two-flag `archaic`/
`labiovelar` scheme and arabic.js's single `extended` flag into one check)
instead of being hardcoded to Amharic's row data.

**Per-script color theme, not just font** (`src/App.css`, `App.jsx`): the
`.lang-{language}` wrapper class (previously only overrode `--fidel-font`)
now moved up to wrap the whole `.app` shell — not just individual mode
pages — so header/nav theming is covered too, and re-themes the actual
brand palette (`--primary`/`--primary-light`/`--primary-dark`/`--green`/
`--green-light`) under `.lang-arabic`, distinctly different from Amharic's
Ethiopian-flag green/gold/red rather than the same palette with different
letters on it. Went through four iterations in one session based on live
user feedback each time (all screenshot-verified against the running app,
not just built):
1. First pass invented a deep-teal-and-maroon palette out of nothing.
2. User: the pan-Arab colors are actually green/white/black/red (shared
   across the Jordanian, Palestinian, Sudanese, Kuwaiti, UAE, Syrian, and
   Iraqi flags — not any one nation's). Redone with `--primary` as
   near-black (ink/calligraphy feel) and true green/red/gray accents.
3. User: the black-led header/nav read as too harsh, wanted more green.
   Rebalanced rather than just softening the black — green became the
   actual primary (`#0b6e4f`, header/nav/"Lesson" button), black moved
   down to a secondary accent (one flag-stripe segment, one stat-card
   border). `#0b6e4f` is deliberately a different, deeper/more-emerald
   shade than Amharic's brighter grass-green `#1a7a40` — same color
   *family* as requested without landing back on "just Ethiopia's green
   again," which was the original problem.
4. A desktop screenshot from the user made a leftover problem obvious that
   phone-width screenshots hadn't caught clearly: `--gold`/`--accent`
   (kept as its own amber tone through passes 2-3 specifically to avoid
   colliding with red="wrong answer") was still a genuinely off-palette
   5th hue — visible on the "Mastered" stat card, and worse, muddying the
   level card's "Lesson" button, whose `linear-gradient(--primary,
   --accent)` faded from green into gold. Fixed by reusing the lighter
   green (`--primary-light`) for `--accent`/`--gold` under `.lang-arabic`
   instead — mastery stays visually distinct from the darker primary green
   via lightness, not a separate hue, and the button gradient became a
   clean green-to-green fade. One variable-level change cascaded correctly
   everywhere `--gold`/`--accent` is used app-wide (stat card, `.btn-lesson`,
   mastery badges/stars elsewhere).
**Current state**: `--primary`/`--green` = deep emerald green (`#0b6e4f`),
`--accent`/`--gold` = a lighter green (`#3f9d78`, reused from
`--primary-light` — mastery indicators stay green, not amber), secondary
accents from `--flag-2` (black, `#1c1c1e`) and `--flag-3` (red, `#c8102e`)
show up in the hero flag-stripe and one stat-card border each. `--flag-4`
is a neutral gray standing in for "white," which has no visible use as a
border/stripe color against this app's light background (left implicit via
the page/card surface instead of forced in anywhere). The palette is now
strictly green/black/red/gray, matching what the user actually asked for.
The Dashboard's `--flag-1..4` variables replaced what used to be **literal
Ethiopian flag hex codes** (`#078930`/`#FCDD09`/`#DA121A`/`#0F47AF`)
hardcoded directly into CSS rules with no variable at all — Amharic's
`:root` defaults are exactly those old hex values (including its own
still-gold `--gold`/`--accent`), so zero visual change there. The header's
flag emoji is `SCRIPTS[activeLanguage]?.flag` (🇪🇹/🇸🇦) instead of a
hardcoded 🇪🇹. `.btn-eth-green`/`.btn-eth-yellow` (Quick Start's
"Lesson"/"Writing Quiz" buttons, the only two `btn-eth-*` variants that
still show when Arabic is active) get a direct `.lang-arabic` gradient
override since their gradients were literal hex, not var-driven — Writing
Quiz's button specifically is red, not gold/green, since it isn't a
mastery indicator and has no reason to borrow that color. Verified with
Playwright after each iteration, including at desktop width for the last
one: full app (header, nav, Dashboard, Learn, Quiz)
reskins correctly when Arabic is selected, and switching back to Amharic
reproduces the exact original look pixel-for-pixel every time.

**Backend/cloud sync for Arabic progress — done this session, needs a
production migration + redeploy before it's live:**
- `db/schema.sql`: `char_progress`/`phrase_progress`/`number_progress`/
  `reading_progress` each got a `language TEXT NOT NULL DEFAULT 'amharic'`
  column and their PK widened to include it (`writing_progress`
  deliberately did **not** — see the comment above it in schema.sql: every
  script's char ids are already namespaced apart at the app-data level, and
  `src/utils/writingProgress.js` has no per-language logic anywhere, so it
  already worked correctly for Arabic with zero backend changes, confirmed
  by testing). `user_settings` did **not** get its PK widened either
  (would've duplicated genuinely global fields like `audio_enabled`/streak
  across a row per language for no reason) — instead it keeps
  `highest_unlocked_level` meaning "the default language's level"
  (unchanged) plus a new `highest_unlocked_levels JSONB` column holding
  `{[language]: level}` for every other script, mirroring
  `getLangHighestField`'s bare-field-for-default/derived-field-for-everyone-else
  split on the client. All of this is written as idempotent `ALTER TABLE
  ... ADD COLUMN IF NOT EXISTS` + a `DO $$ ... $$` block per table that
  checks the current PK's column count before widening it, so re-running
  `schema.sql` (the established pattern here) is still always safe — tested
  by running it twice locally, second run is a clean no-op, and confirmed
  existing rows correctly backfilled `language='amharic'` with zero data
  loss.
- `server/routes/progress.js` rewritten: GET buckets `char_progress` rows by
  their `language` column into the client's `chars`/`${lang}Chars` field
  naming (`charsFieldName`/`levelFieldName` helpers derive the field name
  from the language id via regex, no per-script hardcoding — a 3rd script
  needs zero route changes). PUT does the reverse (`collectLangChars`/
  `collectLangLevels`), upserting each language's chars under its own
  `(uid, language, char_id)` row and merging non-default levels into
  `user_settings.highest_unlocked_levels` with a per-key `Math.max` in JS
  (done in JS rather than a single SQL expression — a per-key GREATEST over
  a JSONB map has no clean one-shot SQL form; the existing default-language
  column keeps using SQL `GREATEST` since that's a plain int). DELETE was
  already language-agnostic (wipes all rows for the uid regardless of
  column) and needed no changes.
- No `firebase.js`/`progress.js` client changes were needed at all — the
  client already sends its whole progress object (including
  `arabicChars`/`arabicHighestUnlockedLevel` when present) on every save;
  the gap was entirely that the server didn't know to look for those
  fields yet.
- Verified end-to-end against local Postgres + a locally-run backend
  instance + real Firebase anonymous auth (Playwright, same-context reload
  to force a fresh GET): answered an Arabic quiz question, confirmed the
  resulting Postgres row has `language='arabic'`, and confirmed a page
  reload's GET response correctly reassembles it into `arabicChars`. Test
  rows cleaned up afterward.
- **Still needs, before this is live for real users**: run the new
  `ALTER TABLE`/`DO` blocks from `db/schema.sql` against Neon via the SQL
  Editor at console.neon.tech (same manual step as every past schema
  change here — nothing runs this automatically), then a manual Render
  redeploy of `server/` per the usual deployment checklist below.

**Arabic character audio — generated this session, all 113 files exist and
are wired up.** Decision needed first: what should each letter's audio
actually *say*, since a bare consonant alone isn't pronounceable? Confirmed
with the user: consonant + short fatḥa vowel (e.g. ب → بَ, "ba"), matching
the phonetic-sound teaching style the app already uses (cards ask "what
*sound* does this make", not "what's this letter's name"). ا and آ are
already self-contained long-ā values and get no added vowel.
- `src/data/arabic.js`: new `getAudioText(row)` export computing that text
  per row (every positional form of one letter sounds identical, so all of
  a row's forms share one recording) — single source of truth, used by both
  the generation script and the client's browser-speech fallback so they
  never say different things.
- `getAllChars()` in both `fidel.js` and `arabic.js` now stamp a
  `language` field onto every char object (`'amharic'`/`'arabic'`); Arabic's
  also gets `audioText`. The few places that hand-build char-shaped objects
  instead of going through `getAllChars()` (`LearnMode.jsx`'s row-forms map,
  `LessonMode.jsx`'s `IntroStep`, `WritingPractice.jsx`'s
  `WritingProgressGrid`) were updated to stamp the same two fields via
  `script.id`/`script.getAudioText?.(row)` — `scripts.js`'s registry now
  exposes `getAudioText` only on Arabic's entry (Amharic doesn't need it,
  each form's `char` is already the exact sound to speak).
- `src/utils/audio.js`: `playCharAudio` now resolves its browser-speech
  fallback voice by the character's own `language` (a new
  `resolveVoiceForLanguage(language)`, Map-cached per language instead of
  the old single `_amharicVoice` variable) instead of always assuming
  Amharic, and speaks `charObj.audioText || charObj.romanization` (Arabic
  uses the real vowelized text; Amharic's fallback is byte-identical to
  before). Every other `play*Audio` function (phrases/numbers/words/
  sentences/dialogues/stories) is unchanged — they're Amharic-only content
  and still always use the am-ET voice specifically.
- `scripts/find-missing-audio.js` now also checks character audio for both
  scripts (previously it only covered phrases/sentences/dialogues/stories/
  words — character audio existed already for Amharic but was never
  actually tracked by this pipeline). `scripts/generate-missing-audio.js`
  picks its Google Cloud TTS voice per-entry now (`am-ET` FEMALE / `ar-XA`
  FEMALE) instead of hardcoding Amharic's.
- Actually ran the generation (the existing `GOOGLE_API_KEY` in
  `server/.env`, already used by the live-sentence-generator feature,
  worked against the plain TTS `text:synthesize` endpoint too) — all 113
  Arabic character files generated successfully on the first pass,
  `find-missing-audio.js` now reports 0 missing for either script. Verified
  in the running app via Playwright that `playCharAudio` actually fetches
  and plays the new local MP3s (HTTP 206 on `/audio/alif_1.mp3` etc.), not
  falling through to the browser-speech path. Files are untracked in git as
  of this session (same as any other new content batch) — need `git add`
  + commit like the rest of this session's work once reviewed.
- **Not verified: actual pronunciation quality.** Claude can't listen to
  audio — the user should spot-check a handful, especially the hamza-seat
  rows (extended content, gated behind Settings → Extended characters),
  before treating this as fully done.

**Full alphabet chart made language-aware** (`src/components/FullChart.jsx`,
`ChartModal.jsx`): both now take a `language` prop and resolve via
`getScript(language)` instead of hardcoding `fidel.js`'s `FIDEL_ROWS`/
`LEVELS`/`VOWEL_ORDERS` — the dedicated "Chart" nav page and the in-quiz
"Chart peek" button (`QuizMode.jsx`, `LessonMode.jsx`'s `QuizStep`, both
previously restricted to `language === 'amharic'` since this component
wasn't ready yet — that restriction is gone now) both work correctly for
Arabic. The row/level rendering logic generalized cleanly (form-lookup,
locked/mastered/seen states, per-cell audio — all already language-
parameterized via `progress.js`/`playCharAudio`), but Amharic's
supplementary rows split into two *named* categories (labiovelar/archaic,
each with its own explainer text) while Arabic's hamza-seat rows are one
undifferentiated "Extended" group — instead of forcing both shapes through
one interface, `FullChart.jsx` branches once on `script.id === 'amharic'`
for the dual-category case and falls through to a generic single-category
renderer (driven by a new `EXTENDED_INFO` string on Arabic's `scripts.js`
registry entry) for everything else. The header key row (`Order: 1 ä 2 u
...` for Amharic) now reads `script.FORM_META` generically, showing
position labels (`Form: 1 Isolated 2 Initial ...`) for Arabic instead.
Verified with Playwright: Arabic chart renders all 7 levels + the hamza
"Extended" section with its info toggle correctly, the in-quiz Chart-peek
modal opens mid-Arabic-quiz and correctly highlights the just-answered
character, and Amharic is an exact functional regression (one intentional
copy change: the page title is now `Full {script} Chart`, e.g. "Full
Amharic Chart" instead of the old hardcoded "Full Fidel Chart", so it
reads correctly for any script).

**Real data bug fixed in `src/data/arabic.js`**: found by the user looking
at the newly-built chart, not by Claude. Alif and its three hamza-seated
variants (`alif`, `alifHamzaAbove`, `alifHamzaBelow`, `alifMaddah` — the
"weak"/alif-family letters) all had their **Final** positional form (order
4) set to the exact same codepoint as their **Isolated** form (order 1),
so the chart showed two identical-looking glyphs instead of the Final
form's actual presentation-form glyph (which carries a small connecting
hook where it joins the preceding letter — e.g. ا vs. the correct ﺎ).
Every other 2-form ("doesn't connect forward") letter — د ذ ر ز و — already
had this right; only the alif family didn't. Fixed using the same
generation method the file's own header comment describes for every other
presentation-form glyph in it (Python's `unicodedata.lookup('ARABIC
LETTER ... FINAL FORM')`, never hand-typed): `ﺎ` (U+FE8E) for alif, `ﺄ`
(U+FE84) for `alifHamzaAbove`, `ﺈ` (U+FE88) for `alifHamzaBelow`, `ﺂ`
(U+FE82) for `alifMaddah`. Wrote a quick one-off duplicate-glyph checker
across all of `ARABIC_ROWS` afterward to confirm no other row has the same
class of bug — none do. Verified visually via Playwright screenshot that
the Final-form cells now render the hooked glyph, distinct from Isolated.

**Fixed a real double-voice audio bug affecting every `play*Audio` function**
(`src/utils/audio.js`, found by the user: "when i press the first lesson it
plays alif in both male and female voice"). Root cause: React
`StrictMode` (enabled in `main.jsx`) double-fires effects on mount in dev,
so `LessonMode.jsx`'s `IntroStep` autoplay effect called `playCharAudio`
twice for the same character. The first call's local-MP3 `audio.play()`
got interrupted (paused) by the second call before it could start,
rejecting with an `AbortError` — but the code treated *any* rejection as
"file missing, fall back to speech synthesis," so the first (superseded)
call spoke via browser TTS while the second call's real recording played
underneath it: two different voices at once. Confirmed the exact mechanism
with a Playwright test that intercepted `HTMLMediaElement.play()` and
`speechSynthesis.speak()` — saw one `REJECTED (AbortError)` / one
`RESOLVED` pair, and (pre-fix) a `SPEAK` call riding along with the
rejection. Fixed with a module-level `playToken` counter: every
`play*Audio` call bumps it via `beginPlayback()`, and before falling
through to a TTS fallback each function now checks `isCurrentToken(token)`
— a superseded call detects it's stale and quietly returns instead of
speaking. Applied uniformly to all eight local-file-then-TTS-fallback
functions (`playCharAudio`, `playPhraseAudio`, `playNumberAudio`,
`playWordAudio`, `playSentenceAudio`, `playSentenceWordAudio`,
`playDialogueLineAudio`, `playStoryPageAudio`), not just the one the user
happened to notice — they all shared the identical latent bug. Re-ran the
same instrumented test after the fix: still one `REJECTED`/one `RESOLVED`
pair (StrictMode still double-fires, that's expected and harmless), but
zero `SPEAK` calls now. `npm run build` clean.

**Read Practice and Flashcards added for Arabic** — a small starter batch
(user explicitly declined full parity with Amharic's ~86 phrases / 7 levels
of words; wanted the quick-start buttons working end-to-end first, more
content later), same incremental spirit as how Amharic's own content grew.
- `src/data/arabicLevelWords.js`: real, hand-verified words for **Levels
  2-3 only** (8 each). Letter availability is the real constraint here —
  Arabic's rows are grouped by visual family for the alphabet lessons (ب ت
  ث together, ج ح خ together, ...), not frequency, so several of the
  language's most common letters (ل م ن و ي) aren't available until Level
  6-7. Every word uses only letters taught by that level or earlier, and is
  fully vocalized (harakat included) — unvocalized Arabic carries no
  short-vowel information at all, so there'd be nothing to sound out
  otherwise. Field name is `text`, not `amharic` — see below.
- `src/data/arabicPhrases.js`: ~12 freshly-curated everyday phrases
  (greetings/courtesy — user explicitly wanted a fresh set, not translations
  of amharicPhrases.js's list). Not level-gated (no `requiredLevel`, unlike
  Amharic's phrases) since it's a small fixed set. Ids prefixed `ar_` so
  they never collide with amharicPhrases.js's ids.
- `src/components/ArabicFlashcards.jsx`: new, deliberately **not** a
  generalization of `CommonPhrases.jsx` (that file is ~1200 lines —
  browse/flashcard/typing/final-test modes, gendered variants, high
  scores — all Amharic-specific complexity not worth retrofitting for a
  12-phrase starter). A smaller single-mode flashcard loop instead, reusing
  `phraseProgress.js` (already fully generic, zero changes needed — same
  precedent as `writingProgress.js` working for Arabic characters with no
  backend changes) and the exact same CSS classes as `CommonPhrases.jsx`'s
  `FlashcardMode` (`.phrase-flashcard`, `.pfc-*`, `.session-summary-box`,
  ...) so it needed zero new CSS. `App.jsx`'s `'phrases'` page now branches
  on `activeLanguage`: `CommonPhrases` for Amharic, `ArabicFlashcards` for
  everything else.
- `WordReadingExercise.jsx` (Read Practice) generalized: a `getWordText()`
  helper checks `word.amharic ?? word.text` rather than renaming
  `levelWords.js`'s `amharic` field on its 137 already-working entries
  (real regression risk for zero benefit) — new Arabic content just uses
  `text` instead. Retry/dedup tracking switched from keying on display text
  to `word.id` (safer, and now needed since `getWordText` means display
  text alone can't reliably key a Set).
- `src/utils/audio.js`: `playWordAudio` and `playPhraseAudio` generalized
  the same way `playCharAudio` was two sessions ago (voice resolved via
  `resolveVoiceForLanguage(word.language)`, text via
  `word.amharic || word.text` / `phrase.amharic || phrase.arabic`) — the
  many gendered/formal/group-variant fields on Amharic phrase objects
  simply don't exist on Arabic ones, so those branches already no-op
  correctly with no extra guards needed.
- `App.jsx`'s word-drill machinery (`isDrillEligible`, the seen-drill
  localStorage key, `LEVEL_WORDS` lookups, the drill-trigger logic in
  `handleProgressUpdate`) — previously flatly Amharic-only (`if (language
  !== 'amharic') return`) — now branches on `getScript(language).LEVEL_WORDS`
  instead, and tracks "highest level last render" **per language**
  (`prevHighestLevelByLang`, a lazily-populated object keyed by language,
  replacing the old single Amharic-only ref) so leveling up in Arabic can
  trigger its own word-drill popup independently of Amharic's. The
  Level-7-mastery special case (`isLevel7Mastered`) stays hardcoded
  Amharic-only — no other script's word content reaches its final level
  yet. `Dashboard.jsx`'s "Read Practice"/"Flashcards" quick-start buttons
  and `LevelCard.jsx`'s per-level "Read" button now check
  `script.LEVEL_WORDS`/`script.hasPhrases` (new registry fields) instead of
  a hardcoded `language === 'amharic'`.
- Audio generated the same way as the character-audio pass: extended
  `scripts/find-missing-audio.js`/`generate-missing-audio.js` to cover the
  new word/phrase content, ran it with the existing `GOOGLE_API_KEY`, all
  28 files (16 words + 12 phrases) generated successfully on the first
  pass, `find-missing-audio.js` reports 0 missing.
- **Found and fixed a real, unrelated regression while checking whether
  the existing cloud-sync pipeline would "just work" for Arabic phrases**
  (it does, by the same ID-namespacing logic as `writing_progress`): the
  previous session's schema migration had widened `phrase_progress`/
  `number_progress`/`reading_progress`'s primary keys to `(uid, language,
  ...)` "as cheap insurance," but their routes' `ON CONFLICT (uid,
  phrase_id)` clauses (etc.) were never updated to match — meaning saving
  a *second* update to any already-existing phrase/number/reading-progress
  row would have thrown a Postgres error the moment that migration reached
  a real database. Caught before it ever reached Neon (only run locally).
  Reverted the column/PK-widening on those three tables entirely rather
  than fixing the routes to match — unlike `char_progress` (where the
  *client* genuinely splits state by language, `progress.chars` vs.
  `progress.arabicChars`, so the server needs the column to bucket GET
  responses correctly), none of these three ever get read back split by
  language, so the column was serving no purpose to begin with. Verified
  by re-running `schema.sql` against local Postgres: all three tables back
  to their original 2-column PKs, no `language` column, re-running the
  file again is a clean no-op.
- Verified with Playwright end-to-end, including simulating Level 1
  mastery via localStorage to unlock Level 2's word content (a fresh test
  account starts locked, correctly showing "Finish Level 1..."): Flashcards
  session (flip, grade, score tracking, advancing to the next phrase) and
  Read Practice's Level 2 word drill (reveal, romanization + meaning +
  audio, grading) both work correctly end-to-end for Arabic. `npm run
  build` clean throughout.
- **Home page (Dashboard) Quick Start button colors iterated 3x more in
  this same conversation** based on live user feedback on the *specific*
  new buttons this work exposed: "Writing Quiz"/"Read Practice" both
  rendered red (a real clash — Writing Quiz had inherited the Arabic
  red override from an earlier pass, while Read Practice's default
  Amharic red gradient happened to be a similar hue) and "Flashcards" was
  still literally blue (never themed for Arabic at all, straight off the
  actual pan-Arab palette) — fixed so all four Quick Start buttons are
  distinct colors drawn from the real palette. Then: user found the
  resulting black/gray flat-grayscale buttons "bland" next to the vivid
  green/red ones — warmed both into bronze/leather-black (Writing Quiz)
  and parchment/champagne-silver (Flashcards) gradients instead of flat
  desaturated gray, which reads as designed rather than just "colorless."

**Whole-page color coherence pass** ("can you make the colors of the whole
page more coherent"): grepped `App.css` for every hardcoded hex color
outside the `:root`/`.lang-arabic` variable blocks — the per-page/per-
button spot-fixes so far had left several small pieces of chrome still
hardcoded to Amharic-specific colors that never got swept up. Found and
fixed:
- **`.dashboard-page .hero-title`** (the big "Polyglyph" heading) — was a
  literal `linear-gradient(135deg, #0d5c2e, #8b0d10)` (dark green → dark
  red) with a code comment literally reading `/* Dashboard — Ethiopian
  flag theme */`, completely unthemed. This is what made "Polyglyph" look
  muddy olive-brown in every Dashboard screenshot this whole conversation,
  Amharic included — a green→red blend is inherently brownish right at
  the text midpoint, just not flagged as "wrong" for Amharic since green
  and red are 2 of its 3 flag colors so it still read as "on brand" despite
  the muddy rendering. Replaced with a same-hue `var(--primary-dark)` →
  `var(--primary)` gradient — properly themed *and* fixes the muddy-text
  problem for both scripts, not just Arabic. This is a genuine, deliberate
  visual change to Amharic too (not byte-identical to before this pass),
  but strictly a quality improvement, not a regression.
- **`.tip-box`** (Learn Mode's "How positional/vowel forms work" box) had a
  hardcoded `#ffe082` (bright yellow) border even though its background/
  summary-text already correctly used `var(--gold-light)`/`var(--gold)` —
  now the border does too, so it doesn't sit oddly yellow on an otherwise
  green Arabic page.
- **`.chart-cell-mastered`** (Full Chart's mastered-cell styling) had the
  same pattern — themed `background`, hardcoded `#d4b840` border. Fixed to
  `var(--gold)`.
- **Three separate hover/selected states** (`.btn-read:hover`,
  `.mg-card:hover`, `.mg-selected` — the per-level "Read" button and
  MatchingGame's match-step cards) all used a hardcoded light periwinkle-
  blue `#EEF0FC`, a leftover from Amharic's original 4-color quick-start
  set (which included blue) that never got swept into the variable system.
  Switched all three to `var(--green-light)`, tying them to each script's
  actual primary color instead of a hardcoded blue that doesn't exist
  anywhere in the Arabic palette at all.
- Deliberately left `.header-streak`'s flame icon color (`#ffb020`, bright
  orange) alone — "streak fire" being orange is such a universal, expected
  UI convention (independent of brand palette) that theming it away felt
  more likely to look wrong than leaving it, unlike the fixes above which
  were all genuine leftover-Amharic-default bugs.
- Verified with Playwright: Arabic Dashboard/Learn now read as coherently
  green-forward throughout (no more stray yellow/blue), and Amharic
  reproduces the same look as always except for the now-cleaner hero title
  gradient. `npm run build` clean.

## Recently shipped (most recent first)
- **Stories batch expanded 4 → 12**, pulling the rest of the low-hanging fruit
  from the same African Storybook GitHub markdown mirror
  (`global-asp/asp-source`) used for the first batch: 8 new entries in
  `src/data/stories.js` (`story_i_love_to_read`, `story_tell_me_happy_sad`,
  `story_counting_animals`, `story_counting_cats`, `story_house_for_mouse`,
  `story_wise_man`, `story_askale`, `story_greedy_kinde`), all plain CC-BY.
  Deliberately skipped one candidate (`0068_ስንት`, a counting-body-parts
  drill) to avoid a third near-duplicate counting story alongside the two
  kept, and skipped one of a duplicate pair (`0122`, a near-identical
  second translation of `0087`'s "I Love to Read"). Two stories needed the
  same treatment as `story_young_abera`: the Amharic translation diverges
  from the English edition (`story_wise_man`'s closing proverb is a
  completely different Amharic idiom than the English version's;
  `story_askale`'s title character is renamed entirely from the English
  original's "Akatope"), so those `meaning` fields are direct translations
  of the actual Amharic text, not copy-pasted English. All 17 stories in
  the repo have now been reviewed; 5 remain unused (`0068`, `0122` —
  deliberately skipped, see above — plus `0166` "The Rich Girl" (CC-BY, a
  kindness-vs-pride fable with a fairly dark ending for the unkind sister),
  `0222` "The Devil's Shawl" (CC-BY, a folk-religious reconciliation story),
  and `0343` "Tilahun Who Saved His Father" (CC-BY, touches on a parent's
  drinking, resolves positively) — each passed over for this batch as
  tonally heavier than what got picked, not for licensing or quality
  reasons, worth a look for a future batch that wants more range. Bloom
  Library's much bigger catalog (mentioned below) is still untouched too.
  81 new audio files generated across the two rounds via the
  existing `find-missing-audio.js`/`generate-missing-audio.js` pipeline, all
  present in `public/audio/stories/`, `find-missing-audio.js` reports 0
  missing.
- **Read mode's gate replaced with a level-based one, decoupled entirely
  from the Common Phrases Final Test.** Went through three states in one
  session: full gate (`phraseTestPassed`, i.e. Level 7 mastery + passing the
  Final Test) → removed entirely (argument: illegible content already gives
  a beginner the same "can't use this" signal a hard block would, so the
  gate wasn't protecting anything) → reconsidered and landed on a **partial
  gate**, `isReadModeUnlocked(progress)` in `src/utils/progress.js` = has
  reached Level 6 of 7 (`READ_MODE_MIN_LEVEL` constant there). The "remove
  entirely" argument proved too much — it would justify removing the
  level-progression gates too — and didn't distinguish a brand-new Level-1
  user (for whom Read is guaranteed useless, decoding ability is the
  bottleneck regardless of vocabulary knowledge) from someone most of the
  way through who just doesn't want to grind the last couple levels first.
  Level 6 blocks the former, not the latter — originally set to 5, but
  "reached Level N" only guarantees ~85% mastery of levels 1..N-1 (the
  unlock threshold), not full mastery, so Level 5 only guaranteed ~49% of
  the 231-character core alphabet, not "most of it" like the copy claimed;
  Level 6 guarantees ~62%, a real middle ground between that and Level 7
  (~75%, close enough to the original full-mastery gate to barely loosen
  anything). `SentenceReader.jsx`'s
  `LockedScreen` is back but simpler than the original (no checklist, no
  admin bypass, just "Level {current} of 7") since there's no discrete
  action to complete, just normal practice. The nav's lock-icon/dimmed
  treatment (`nav-locked` in `App.css`, `isReadLocked` in `App.jsx`) is back
  too, now genuinely meaningful again since the gate is real. Fixed a
  correctness bug found along the way: the Final Test's pass/fail screens in
  `CommonPhrases.jsx` still said "Read mode unlocked!" / "you need 85% to
  unlock Read mode" — false since the first "remove entirely" step, doubly
  false now since Read's gate has no relationship to the Final Test at all
  anymore. Copy fixed to just describe the test result. As a follow-up, the
  Final Test's own attempt-gate (`isLevel7Mastered` required to try it) was
  also removed — once it stopped unlocking anything, it was the only mode on
  the Common Phrases page still gated on full mastery while
  Browse/Flashcard/Type are all open from Level 2 on; it already scopes its
  content to `getUnlockedPhrases(highestLevel)` like the others, so an early
  attempt is just a smaller/easier version, not exposure to ungated content.
- **Passages tab split into "Stories" and "Dialogues" sub-tabs**
  (`passagesSubTab` state in `SentenceReader.jsx`) instead of stacking both
  sections in one scroll — done ahead of adding more stories, since Stories
  is expected to grow much larger than Dialogues' fixed ~12 (the Bloom
  Library catalog alone is 48+ books) and a single stacked scroll would
  eventually bury Dialogues. Stories renders first (matches the
  Sentences tab's Generate-first convention: heritage speakers who already
  understand spoken Amharic are this app's real primary audience once
  they've cleared the levels, so unconstrained real content leads).
  Bookmark filter moved to an icon-only toggle at the end of the main
  Sentences/Passages tab row (`.read-bookmark-filter`) after two rounds of
  layout feedback — it previously looked like a third tab option.
- **Lesson mode now actually persists progress.** `QuizStep`/`AudioStep` in
  `LessonMode.jsx` now call `onProgressUpdate(recordAnswer(...))` per
  answer, same as `QuizMode.jsx` — previously `onProgressUpdate` was
  accepted as a prop but never called anywhere in the file, so a full
  "Lesson complete!" run recorded nothing toward mastery, admin stats, or
  even the user's own progress. `MatchStep` deliberately still doesn't
  count: `MatchingGame.jsx` only returns one aggregate `errors` count per
  round with no per-character attribution, and with only 4 pairs the last
  match is always forced/zero-signal, so it can't feed the per-character
  net-score system cleanly the way Quiz/Audio's independent-choice
  questions can.
- **Page navigation now resets scroll to top** (`window.scrollTo(0, 0)` at
  the top of `navigate()` in `App.jsx`) — there's no router, so switching
  pages was just a React state change and the browser kept whatever scroll
  position the previous page was at. Affected every page, not just Read;
  Read's long content just made it obvious.
- **`DIALOGUES` cleaned up the same way `SENTENCES` was (35→40): audited for
  repetitive templates, cut/merged the worst offenders, landed on a clean
  round number.** Went from 15 to 12. Before: 11/15 dialogues opened with
  "ሰላም" and closed with the identical "አመሰግናለሁ! / ምንም አይደለም!" pair, and 5 of
  them (`dial_hotel`, `dial_minibus`, `dial_around_town`, `dial_cinema`,
  `dial_market`) were structurally near-duplicates, just chaining "is X
  near/far?" Q&A with the noun swapped, the dialogue-scale version of the
  "X እፈልጋለሁ" problem the original 35 sentences had. Consolidated those 5
  into 2 richer ones: `dial_directions` (hotel + minibus, keeps the
  charming "I don't understand, go slowly" beat) and `dial_errands` (around
  town + cinema + market folded into one natural outing: bank, pharmacy,
  cinema, then market bargaining), dropping some of the more marginal
  loanwords (ካፌ/ኢንተርኔት/ቡፌ/ሳንዱዊች/ፖሊስ from `cognates.js`) that only existed to
  pad out `dial_around_town` rather than serve any real content need — those
  are still valid allowed cognates, just not currently used anywhere in Read
  mode, that's fine, not a requirement. Farewell (ደህና ሁን) reserved for the 4
  dialogues that are genuinely about parting from someone (greeting,
  formal_greeting, intro, airport); every other dialogue now closes on
  something specific to its own scene instead (እግዚአብሔር ይመስገን, ችግር የለም, እንሂድ,
  ቶሎ ሂድ, ቻው, etc.), no two alike. ሰላም-openers dropped from 11/15 to 6/12,
  each remaining one contextually justified (first meeting a stranger, or a
  casual friend catch-up) rather than reflexive boilerplate. `phraseIds` per
  dialogue were also corrected to match actual line content (a few had
  drifted, e.g. old `dial_restaurant` listed `tej` despite ጠጅ never
  appearing in its lines). Deleted the 39 stale audio files for the 5
  removed dialogue ids and generated 20 new ones for the 2 new ids via the
  usual `find-missing-audio.js`/`generate-missing-audio.js` pipeline;
  `validate-reading-vocab.js` passes clean (0 flagged) on the new set.
- **Renamed the "Dialogues" tab to "Passages"** since it now holds both the
  Stories section and the curated dialogues — "Dialogues" stopped being an
  accurate name for the whole tab once Stories was added under it. Only the
  tab label/internal `tab` state value changed (`'dialogues'` → `'passages'`
  in `SentenceReader.jsx`); the `DIALOGUES` data export and its own
  "Practice dialogues" sub-section label are unchanged, since those still
  accurately describe just that one part of the tab.
- **Passages tab (formerly "Dialogues") reworked to add "Stories": real,
  existing Amharic children's stories, not AI-generated.** Mirrors the Sentences tab's heritage-speaker
  vs. beginner split: the existing curated `DIALOGUES` (vocab-constrained,
  built from taught phrases) stayed as-is as the "Practice dialogues"
  section, and a new gold "Stories" section was added above it for heritage
  speakers who want real narrative reading practice, not just phrase-level
  dialogues. Unlike the live sentence generator, these are **not
  AI-generated** — the user was explicit about that — they're real,
  existing children's stories reused with attribution under open licenses.
  Sourced from the African Storybook Initiative (africanstorybook.org) via
  its open-source text mirror at github.com/global-asp/asp-source (17
  Amharic stories there, 15 plain CC-BY). Also researched Bloom Library's
  Amharic catalog (has an OPDS API at api.bloomlibrary.org, ~48+ books with
  real reading-level tags: "first sentences"/"first paragraphs"/"longer
  paragraphs") as a bigger but more license-mixed source (lots of NC/ND/
  Bible-story content) for future expansion — not used for this first batch
  since extracting text means parsing epub/PDF downloads rather than plain
  markdown. First batch: 4 stories in `src/data/stories.js`
  (`story_look_at_animals`, `story_porridge`, `story_come_back_my_cat`,
  `story_young_abera`), each page shaped `{ amharic, meaning }` with a
  `credit` field (text/illustration/translation/license/source) rendered on
  the card. Each page's English meaning is hidden until tapped, then reveals
  + plays audio, same reveal pattern as `DialogueCard`'s lines — **do**
  include translations here, unlike the live generator's short 3-6 word
  sentences: these are longer real narratives with less common/literary
  vocabulary where losing the thread mid-paragraph is a real risk, not just
  simple everyday phrases a heritage speaker recognizes instantly. English
  text was pulled from African Storybook's matching English-language
  edition of each story (same GitHub mirror, `en/` folder, same numeric
  IDs), page-aligned 1:1 with the Amharic version, **except** `story_young_abera`:
  its English original (`young-palinyang`) uses different character names
  (Palinyang', Sausau, Lokeyokoni, Alinyang') and a different call-song than
  the Amharic translation actually reads, so that story's `meaning` fields
  are a direct translation of the Amharic text itself (Abera, Solomon,
  Laqew, Bora), not a copy-paste of the English edition — otherwise the
  names on screen would contradict the English gloss. New `StoryCard`
  component in `SentenceReader.jsx`, new `playStoryPageAudio` in
  `src/utils/audio.js` (same static-file-then-browser-TTS-fallback pattern
  as `playDialogueLineAudio`), audio pre-generated per page via the existing
  `find-missing-audio.js` +
  `generate-missing-audio.js` pipeline. Bookmarking/read-status reuses the
  existing generic `reading_progress` table (`item_id` is just a TEXT
  column, no schema change needed). This was the first batch of 4; see the
  "Stories batch expanded 4 → 12" entry above for the second. Bloom
  Library's much bigger, level-tagged catalog is still untouched — pulling
  from it means building epub/PDF text extraction first, that hasn't been
  done yet.
- **Common Phrases Final Test unlock gate changed twice, ending on Level 7
  mastery.** Was originally gated on having browsed/practiced all 86 phrases
  (`allSeen` in `CommonPhrases.jsx`); the user pointed out this is real
  friction for heritage speakers who already know these everyday phrases
  from speaking Amharic and shouldn't have to click through every card.
  First tried gating on just having *reached* Level 7 (`highestLevel >=
  LEVELS.length`), then tightened to `isLevel7Mastered(progress)` (the same
  check Read mode uses) once we realized the looser version let someone
  pass the Final Test before actually mastering Level 7, leaving Read mode
  still locked afterward in a confusing way. Removed the now-dead
  browse-seen tracking entirely (`browseSeen` state/`onPhraseSeen` in
  `CommonPhrases.jsx`, `loadBrowseSeen`/`markBrowseSeen`/`BROWSE_SEEN_KEY` in
  `src/utils/phraseProgress.js`) since nothing else read it.
  `isReadModeUnlocked` (`src/utils/progress.js`) was also simplified to just
  `phraseTestPassed === true` (dropped the redundant live
  `isLevel7Mastered` re-check) — passing the Final Test already proves
  Level 7 mastery at that moment, and `phraseTestPassed` is a permanent
  flag, so re-checking live mastery on every render meant Read mode could
  silently re-lock if a later practice session knocked a Level 7 char's net
  score back down, a real regression risk that's now closed. The locked
  screen's checklist (`SentenceReader.jsx`'s `LockedScreen`) dropped from two
  items to one ("Pass the Common Phrases final test") accordingly.
- **Live "Generate a sentence" button in Read mode: built, torn down,
  rebuilt from scratch, then fixed for vocabulary repetition and UI clarity.**
  First build was iterated on extensively (constrained → unconstrained
  vocabulary, speed tuning, punctuation, duplicate-avoidance) but the user
  judged sentence quality not good enough and asked for a full teardown.
  Rebuilt immediately after with the same four requirements (any Amharic
  sentence, audio, bookmarking, speed) using the same architecture already
  proven to work mechanically: `server/lib/gemini.js`
  (`gemini-flash-lite-latest`, `thinkingConfig.thinkingBudget: 128`, raw
  `fetch`, no SDK — measured ~500-950ms including TTS), `server/lib/tts.js`
  (Google Cloud TTS REST, base64 MP3, never written to disk),
  `server/routes/generatedSentences.js` (`/generate` with
  retry-on-malformed/duplicate, rate-limited 100/hour per uid via
  `express-rate-limit`; plain CRUD for saved ones), the `generated_sentences`
  table (in `db/schema.sql`, applied to local Postgres — **still needs the
  same manually run against Neon before this works in production**, see
  Deployment checklist), the `generateSentence`/`saveGeneratedSentence`/
  `loadSavedGeneratedSentences`/`deleteSavedGeneratedSentence`/
  `fetchGeneratedAudio` exports in `src/utils/firebase.js`,
  `playAudioFromBase64`/`speakAmharicText` in `src/utils/audio.js`, and the
  Generate button/ephemeral preview/saved-list UI in
  `src/components/SentenceReader.jsx` (`SentenceCard` takes optional
  `onPlayAudio`/`onPlayWordAudio`/`bookmarkTitle` overrides so it serves both
  static and generated sentences). But even after the rebuild, the user
  reported the same few nouns (bank, doro wat, hotel) showing up constantly
  across generations — root cause was `theme` being picked from the app's
  own curriculum categories (`CATEGORY_ORDER` in `amharicPhrases.js`:
  greetings/food/travel/etc.), which are the exact categories the 40 static
  `SENTENCES` already draw canonical vocabulary from, so theming off them
  just steered Gemini back to the same "textbook" nouns. Fixed by replacing
  that with a ~95-item pool of specific, curriculum-independent everyday
  micro-scenarios (`THEMES`/`pickTheme()` in `server/lib/gemini.js`) too
  narrow for the model to fall back on one canonical answer, plus a live
  `extractOverusedWords()` in the route that scans the session's recent
  sentences and tells Gemini by name not to reuse whatever's already shown
  up twice. User confirmed this fixed the variety problem. Then did two UI
  passes: (1) added `ReadSectionHeader` (gold "Generate your own" vs. green
  "Practice sentences" sections in `SentenceReader.jsx`/`App.css`) so the
  AI-generated and curated-40 sentences aren't confused for each other,
  including a bookmarked-only-view variant that swaps the generate header to
  "Saved generated sentences" instead of showing an inert generate button;
  (2) fixed inconsistent ad hoc spacing by wrapping each section in a flex
  column with one consistent `gap` instead of scattered inline
  `marginBottom`s, and fixing the saved-generated list's label which had
  been sharing the same large flex gap as the cards themselves. Duplicate
  avoidance checks both the 40 static `SENTENCES` and a client-tracked,
  session-only `recentGeneratedTexts` ref (capped at 20, never persisted).
  Backend verified via direct smoke tests (694-964ms end-to-end,
  no duplicates, correct punctuation, DB round-trip); the vocabulary-variety
  fix was also smoke-tested (8 generations, 8 distinct topics/nouns). The
  Dialogues tab has no equivalent generate feature and no matching section
  header yet — user flagged this as a gap but said to hold off on deciding
  scope (just polish vs. also building AI-generated dialogues) for now.
- **`SENTENCES` went from 35 to 40, now covering all 86 `amharicPhrases.js`
  entries on its own and with less template repetition than the original 35
  had.** Two separate passes: (1) previously 32 phrases were only used in
  `DIALOGUES`, a different tab; added new sentences to close that gap,
  several phrases per entry (e.g. `bill_minibus`, `doro_misir_food`) rather
  than one phrase per sentence (first pass added 18 one/two-phrase
  sentences reaching 53 total, consolidated down after user feedback that
  53 felt like too many). (2) User then asked whether the *original* 35 had
  even been reviewed for quality, they hadn't been. Audited them: the
  "X እፈልጋለሁ" (I want X) template appeared 8 times and "is X good/well?"
  appeared 6-7 times, same grammar, different noun, not real variety.
  Merged the clearest near-duplicates in place (e.g. `want_taxi` +
  `silk_want` → `taxi_phone_want`; `wifi_good` + `pizza_good` →
  `wifi_pizza_good`), landing at a clean 40. `travelEssential` was
  explicitly ruled out as a quality signal for this pass, not a reliable
  proxy for which phrases matter. Audio generated/cleaned up for all
  additions and removals via the usual `find-missing-audio.js` +
  `generate-missing-audio.js` pipeline. This content work is independent of
  the live-generation feature above and stayed in place when that got torn
  down.
- **`scripts/validate-reading-vocab.js`**: audits `readingSentences.js` against
  the actual allowed vocabulary (Common Phrases + new `src/data/cognates.js`
  centralized loanword/proper-noun list + `ethiopicNumbers.js` + the fixed
  connector set) and flags any word not in that set — this is what "the AI
  sentence creator" turned into (see LOG.md): rather than a live LLM API
  integration, new Read-mode content is Claude-drafted directly in
  conversation, gated by this script instead of a new API key/dependency.
  Best-effort suffix stripper (definite -ው/-ቱ/-ሉ, object -ን, possessive
  -ቴ/-ሜ), not exhaustive Amharic morphology. Run it after any
  `readingSentences.js` edit: `node scripts/validate-reading-vocab.js`.
  When it catches a real gap, prefer teaching the missing word/variant over
  rewording around it if the word is genuinely useful (see LOG.md — this is
  how ይናገራሉ/እባክዎ got fixed, by adding `formalAmharic` fields rather than
  deleting the honorific dialogue lines that used them).
- **Bookmarks + synced read-status** for Read mode's sentences/dialogues
  (`reading_progress` table, `server/routes/readingProgress.js`,
  `src/utils/readingProgress.js`). Fifth instance of the
  schema-table/GET-PUT-route/client-utils/`onAuthChange`-effect sync pattern
  in this codebase — see LOG.md if a sixth is ever needed, it's a
  well-worn template by now. **Needs a Neon migration + Render redeploy
  before it works in production** — verify both happened.
- Guest/user **location tracking** in the admin dashboard: self-hosted IP
  lookup (`geoip-lite`, npm package, no third-party API calls), stores only
  the derived country/city, never the raw IP. Refreshes on every login;
  a failed lookup keeps the last known value instead of blanking it.
  Schema migrated to Neon and confirmed by the user. **Verify Render was
  redeployed after this** if location isn't showing up yet.
- Full **visual redesign**: replaced ~150 emoji with `lucide-react` icons
  app-wide (nav, buttons, feedback, celebratory moments with subtle
  animations), bolder button/card styling (gradients, elevation tiers), nav
  restructured to 5 top-level items + a "More" bottom sheet on phone, full
  9-item bar on desktop (CSS breakpoint at 768px, see `.nav-item-overflow`
  in `App.css`).
- Fixed the "requires a tiny scroll to reach the button" issue across every
  mode — established pattern: `.quiz-next-bar` (position: fixed) for
  full-page contexts + a page-level `padding-bottom: 6rem` class, or
  `.wr-sticky-footer` (position: sticky) for modal contexts (Row Drill, Word
  Reading Exercise) since the modal itself is the scrolling ancestor.
- Em-dash sweep: removed em dashes used as **sentence breaks** throughout UI
  copy and data-file notes (`fidel.js`, `amharicPhrases.js`). Kept
  connector-style **"X — Y" labels** (row titles like "ፈ — fä family", page
  titles like "Admin — 5 users") since that's a distinct, intentionally-kept
  format — see the memory file `feedback_no_em_dashes.md` for the full rule.
- Sign-in nudge now fires on three triggers (first completed session,
  level-up, or full Level 1 mastery), not just level-up.

## Known non-critical issues / deliberately left alone
- **`MixedReview.jsx` was deleted (2026-12-18)** — it had been dead code
  (never imported) and recorded answers without a language, so it would have
  logged Arabic answers as Amharic if ever reconnected. Git history has it.
- **`src/data/fidel.js` character notes still contain 💡 as literal content**
  (not a UI icon) — rendered as plain text via `{c.note}` at 5+ call sites.
  Explicitly out of scope for the icon redesign (that pass was about UI
  chrome, not data content); would need both data-file edits and
  render-site restructuring to fix properly. Not yet requested by the user.
- **OAuth/Google-sign-in fixes can't be tested live by Claude** — no way to
  drive a real multi-account Google popup flow in this environment. Always
  ask the user to verify manually after these ship.

## Deployment checklist
1. Frontend-only change → push to `main`, Vercel picks it up automatically.
2. Backend (`server/`) change → push, **then manually redeploy on Render**
   (dashboard → the service → redeploy). Nothing does this automatically.
3. Schema change (`db/schema.sql`) → manually run the new
   `ALTER TABLE`/`CREATE TABLE` lines against Neon via the SQL Editor at
   console.neon.tech. **Watch out**: a fresh Neon SQL Editor pre-populates
   placeholder example queries (`playing_with_neon` table) — don't run those,
   only the actual migration lines.
4. New env var added → set it in both local `server/.env` and Render's
   dashboard env vars; Render does not read from `.env.example` or infer
   anything, it needs the real value entered manually.

## Where to look
- Auth logic: `src/utils/firebase.js`, `src/App.jsx` (the `onAuthChange` effect)
- Admin dashboard: `src/components/AdminDashboard.jsx`, `server/routes/users.js`
- Read mode (sentences/passages, bookmarks, read-status): gated on reaching
  **Level 6 of 7** (`isReadModeUnlocked` in `src/utils/progress.js`,
  `READ_MODE_MIN_LEVEL` constant there), fully decoupled from the Common
  Phrases Final Test now — see LOG.md for how this went through "full gate"
  → "no gate" → "partial gate" in one session. `src/components/SentenceReader.jsx`
  (`LockedScreen`), `src/utils/readingProgress.js`, `server/routes/readingProgress.js`
- Live "Generate a sentence" (unconstrained AI sentence + audio + save):
  `server/lib/gemini.js`, `server/lib/tts.js`,
  `server/routes/generatedSentences.js`, the `generated_sentences` table in
  `db/schema.sql`. Per-word tap audio goes through the real backend TTS too
  now (`POST /generated-sentences/word-audio`, `fetchGeneratedWordAudio` in
  `firebase.js`) — it used to be the one place in the app relying on
  browser-only `speechSynthesis` with no fallback, silent on any
  browser/OS without an Amharic voice installed.
- Common Phrases Final Test: **not gated at all now** either (attempt-gate on
  `isLevel7Mastered` removed) — it's just another practice mode like
  Browse/Flashcard/Type, scoped to `getUnlockedPhrases(highestLevel)` same as
  the others, available from Level 2 onward same as the rest of the page.
  `src/components/CommonPhrases.jsx` (`MODES`, `PhraseTestMode`)
- Stories (heritage-speaker real-story reading, now its own sub-tab inside
  Passages alongside Dialogues — `passagesSubTab` state in
  `SentenceReader.jsx`): `src/data/stories.js`, `StoryCard` in
  `src/components/SentenceReader.jsx`, `playStoryPageAudio` in
  `src/utils/audio.js`
- Shared CSS patterns/design tokens: `src/App.css` (`:root` variables,
  `.quiz-next-bar`/`.wr-sticky-footer` no-scroll patterns, `.nav-item-overflow`
  responsive nav breakpoint)
- Progress/mastery logic: `src/utils/progress.js` (`getLevelProgress`,
  `isLevelUnlocked`, mastery = net score ≥ 5 reading / ≥ 3 writing)
- Sound-alike character handling: `SOUND_GROUPS` in `src/utils/quiz.js`
  (excludes historically-merged-pronunciation pairs from audio quiz — correct,
  they're genuinely indistinguishable by ear) vs. `unambiguousChars` in
  `WritingPractice.jsx` (excludes by raw romanization-string collision — every
  sound-group row needs its own distinct romanization spelling in `fidel.js`
  or Writing Quiz silently drops the whole row forever, not just sometimes;
  see LOG.md for how ጰ/ፐ both being plain `p` did exactly this to ፕ)
- Read-mode vocabulary audit: `scripts/validate-reading-vocab.js`,
  `src/utils/readingVocab.js` (allowed-vocab builder/checker), `src/data/cognates.js`
  (centralized loanwords/proper nouns not in `amharicPhrases.js`)
- Multi-script architecture (Arabic in progress, see "In progress" above):
  `src/data/scripts.js` (the registry — resolve data through this, not
  `fidel.js`/`arabic.js` directly, and the one place `DEFAULT_LANGUAGE`
  is defined), `src/data/arabic.js` (Arabic alphabet + hamza seats +
  diacritics). The old plan file `~/.claude/plans/mutable-greeting-flame.md`
  is gone; decisions now live in this file. Language switch UI: `.header-lang` in `App.jsx`
  (header dropdown, not Settings).

## Separate from this file
The user-preferences/feedback/stable-facts memory system at
`/Users/ethansun/.claude/projects/-Users-ethansun-amharic-fidel-app/memory/`
is a **different** system (auto-loaded, covers things like the romanization
convention, IME handling, no-em-dash rule, deployment infra facts). This
continuity folder is specifically for **engineering/project state** — what's
currently true about the codebase and what's in flight. Some overlap between
the two is fine; don't worry about de-duplicating perfectly.
