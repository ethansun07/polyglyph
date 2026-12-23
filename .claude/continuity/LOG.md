# Polyglyph — Session Log

Append-only. Newest entry at the top. Each entry: date, what happened, why it
mattered. This is a narrative for humans and future Claude sessions to
understand *how* the project got to its current state — for what's *true
right now*, see STATE.md instead. Don't edit past entries; if something here
turned out to be wrong, add a new entry correcting it rather than rewriting
history.

---

### 2026-09-10 (cont'd 4) — Arabic theme redone with the actual pan-Arab colors
User called out the first color pass directly: "arent arab colors green white black red." Right —
the deep-teal-and-maroon palette from two entries ago was invented rather than drawn from anything
real. Redid `.lang-arabic` in `src/App.css` using the actual pan-Arab set (green/white/black/red —
shared across the Jordanian, Palestinian, Sudanese, Kuwaiti, UAE, Syrian, Iraqi flags, deliberately
not any one nation's, matching how Arabic itself isn't tied to one country either).

Two judgment calls worth recording: (1) primary went near-black rather than green, both because a
solid black header/button color reads as an ink-and-calligraphy aesthetic fitting for a script-
learning app, and because the app's quiz feedback already uses green="correct"/red="wrong" as a
hard convention — making the *brand* color green too would fight with that semantic elsewhere.
(2) Left `--gold`/`--accent` (mastery-star indicators, used app-wide, not just Dashboard) as gold
rather than folding it into red — pan-Arab red is already claimed by "wrong answer" red throughout
this app, and collapsing "you mastered this" and "you got this wrong" onto the same hue would
actively confuse rather than theme correctly. "White" has no working use as a stat-card
border/flag-stripe color on this app's light background (literally invisible), so left implicit
via the page/card surface rather than forced in as a fourth accent; used a neutral gray in that
slot instead.

Verified with Playwright both directions again: Arabic Dashboard/Quiz now show black header/nav,
green section titles and level-card accents, red streak card and flag-stripe segment, gray
accuracy card, black "Lesson" button — genuinely reads as its own palette now, not a re-tinted
Ethiopia. Amharic screenshot-confirmed unchanged.

Follow-up in the same conversation: user asked "where this gold come from," pointing at the
"Writing Quiz" quick-start button specifically. That one wasn't a mastery indicator at all — it
was just reusing `--gold` for a plain action button with no semantic reason to. Switched
`.lang-arabic .btn-eth-yellow` to red (the actual palette) instead, leaving `--gold` itself
untouched so real mastery/star indicators elsewhere keep their reason for being gold.

Second follow-up, same conversation: "the black is too harsh i think there should be more green."
Rebalanced rather than just darkening black — made green the actual primary (header/nav/Lesson
button), moved black down to a secondary accent (flag-stripe segment, one stat-card border) instead
of leading the whole UI. Picked a deliberately different green shade from Amharic's brighter grass
green (`#1a7a40`) — a deeper forest/emerald tone (`#0b6e4f`) — so this doesn't just recreate the
original "too similar to Ethiopia" problem from the first color pass while still following the
user's direction to lean more green.

Third follow-up: a desktop screenshot from the user made a real problem obvious that the phone-size
screenshots so far hadn't caught clearly — `--gold`/`--accent` (kept as its own amber tone through
both earlier passes specifically to avoid colliding with red="wrong answer") was still showing up
as a genuinely off-palette 5th hue: the "Mastered" stat card's border/star, and worse, the level
card's "Lesson" button used `linear-gradient(--primary, --accent)`, i.e. green fading into gold —
a muddy, unclean-looking transition that was exactly what read as "not clean/Arab" to the user.
Fixed by reusing the lighter green (`--primary-light`, `#3f9d78`) for `--accent`/`--gold` under
`.lang-arabic` instead of inventing a genuinely separate color — mastery stays visually distinct
from the darker primary green (a lightness difference, not a hue collision) without introducing
amber, and the `--primary`→`--accent` button gradient becomes a clean dark-to-light green fade.
This single variable-level fix cascaded correctly everywhere `--gold`/`--accent` is used (stat
card, `.btn-lesson`, mastery badges/stars elsewhere) with no other CSS touched. Screenshot-verified
at desktop width (matching how the user actually saw the problem) and confirmed Amharic — which
still has its own gold — is completely unaffected. `npm run build` clean.

---

### 2026-09-17 — Whole-page color coherence pass finds the real source of the muddy "Polyglyph" title
User: "can you make the colors of the whole page more coherent." Rather than guess at more
spot-fixes, grepped all of `App.css` for hardcoded hex colors living outside the `:root`/
`.lang-arabic` variable blocks — the theory being that a handful of per-component and per-button
fixes over the last several sessions had left some chrome still wired to Amharic-specific colors
that never got swept into the variable system.

The big find: `.dashboard-page .hero-title` (the "Polyglyph" heading, the single most prominent
piece of text on the app) had a literal `linear-gradient(135deg, #0d5c2e, #8b0d10)` — dark green to
dark red — with a code comment that flat-out said `/* Dashboard — Ethiopian flag theme */`. This
had been sitting there unthemed through every single color pass this conversation, and it explains
something that should have been obvious from the very first Dashboard screenshot: "Polyglyph" had
been rendering in a muddy olive-brown the entire time, Amharic included — blending green and red as
a text gradient produces exactly that muddy color right at the midpoint. It just never got flagged
as "wrong" for Amharic specifically, because green and red are literally 2 of its 3 flag colors, so
the muddy result still read as "in the ballpark" even though the actual rendered pixels were never
what anyone intended. Fixed by switching to a same-hue `var(--primary-dark)` → `var(--primary)`
gradient — correctly themed per script *and* eliminates the muddy-midpoint problem entirely, a
genuine quality fix for Amharic too, not just a Arabic accommodation.

Three smaller finds, same root cause (a themed background/text paired with a hardcoded, unthemed
border or hover color): `.tip-box`'s border was a hardcoded bright yellow while its fill was already
`var(--gold-light)`; `.chart-cell-mastered`'s border was hardcoded gold-ish while its fill was
already themed; and three separate hover/selected states (`.btn-read:hover`, `.mg-card:hover`,
`.mg-selected`) all used a hardcoded light periwinkle-blue, a direct leftover from Amharic's
original 4-color quick-start button set (which included blue) that had never been swept into the
variable system even after blue was removed from the actual button colors two sessions ago. Fixed
all four to reference the existing theme variables. Deliberately left the streak flame icon's
orange alone — "fire is orange" is a strong enough universal UI convention that theming it away
seemed more likely to look wrong than leaving it, unlike the others which were all genuine leftover
bugs, not intentional design.

Verified with Playwright: Arabic Dashboard/Learn now read as coherently green-forward with no
stray yellow or blue anywhere, and Amharic reproduces its usual look except for the now-cleaner
hero title (an intentional, beneficial change applying to both scripts, not a regression).
`npm run build` clean.

---

### 2026-09-13 (cont'd 3) — Read Practice + Flashcards added for Arabic (starter batch), plus a real backend bug caught along the way
User: "can you add read practice and flashcards to arabic." Asked upfront how much content to
draft (small starter vs. full ~86-phrase/7-level parity with Amharic) and whether Flashcards
should translate Amharic's existing phrase list or use a fresh set — user picked small starter +
fresh set, then clarified the actual ask was specifically about the Quick Start buttons working,
not a scope negotiation.

**Read Practice**: `src/data/arabicLevelWords.js`, real words for Levels 2-3 only, 8 each. The
letter-availability constraint turned out to be the real bottleneck — Arabic's rows are grouped by
visual family for the alphabet lessons (ب ت ث together, ج ح خ together, ...), not frequency, so
several of the language's most common letters (ل م ن و ي) aren't available until Level 6-7. Hand-
verified every word uses only letters taught by that level or earlier and is fully vocalized
(unvocalized Arabic carries no short-vowel info at all, so nothing would be sound-out-able
otherwise). `WordReadingExercise.jsx` generalized via a `getWordText()` helper checking
`word.amharic ?? word.text` — deliberately did NOT rename `levelWords.js`'s `amharic` field on its
137 already-working entries, since that's real regression risk for zero benefit; new content just
uses a different field name and the component checks both.

**Flashcards**: `src/data/arabicPhrases.js`, ~12 freshly-curated everyday phrases (not translations
of amharicPhrases.js's list, per the user's direction). Deliberately built a new, much smaller
`ArabicFlashcards.jsx` rather than generalizing `CommonPhrases.jsx` (~1200 lines of Amharic-specific
complexity — browse/flashcard/typing/final-test modes, gendered variants, high scores — not worth
retrofitting for a 12-phrase starter). Checked `phraseProgress.js` before touching anything and
found it already fully generic (keyed by phraseId, zero language-specific logic) — same precedent
as `writingProgress.js` working for Arabic characters with zero backend changes, confirmed here by
inspection before building on top of it rather than assuming. Reused `CommonPhrases.jsx`'s exact
CSS classes (`.phrase-flashcard`, `.pfc-*`, `.session-summary-box`) so the new component needed zero
new styling.

Generalized `playWordAudio`/`playPhraseAudio` in `audio.js` the same way `playCharAudio` was two
sessions ago (voice + text resolved via `language`/fallback fields) — Amharic's gendered/formal/
group-variant phrase fields simply don't exist on Arabic phrase objects, so those branches already
no-op correctly with no new guards needed. `App.jsx`'s word-drill machinery (`isDrillEligible`, the
seen-drill localStorage key, the trigger logic in `handleProgressUpdate`) had been flatly
Amharic-only (`if (language !== 'amharic') return`) since the very first Arabic session — replaced
with a `getScript(language).LEVEL_WORDS` check and a per-language `prevHighestLevelByLang` tracking
object (was a single Amharic-only ref) so leveling up in Arabic can trigger its own drill popup
independently.

**Found a real regression while doing due diligence**, not by accident: before building Arabic
phrase cloud-sync, checked whether the existing `phrase_progress`/`server/routes/phraseProgress.js`
pipeline would "just work" for Arabic the way `writing_progress` did (same ID-namespacing logic).
It should have — but a previous session's schema migration had widened `phrase_progress`/
`number_progress`/`reading_progress`'s primary keys to `(uid, language, ...)` "as cheap insurance,"
without updating their routes' `ON CONFLICT (uid, phrase_id)` clauses (etc.) to match. That means
saving a *second* update to any already-existing row in any of those three tables would have thrown
a Postgres error the instant that migration reached a real database — a real bug sitting dormant
because it had only ever been run against local Postgres, never Neon. Fixed by reverting the
column/PK-widening on those three tables entirely rather than patching the routes: unlike
`char_progress` (where the *client* genuinely splits state by language — `progress.chars` vs.
`progress.arabicChars` — so the server needs the column to bucket GET responses), none of these
three are ever read back split by language, so the column was never serving a purpose. Verified by
re-running `schema.sql` against local Postgres: clean revert to the original 2-column PKs, and
running the file a second time is a no-op as always.

Verified everything with Playwright, including faking Level 1 mastery via localStorage to unlock
Arabic's Level 2 word content (a fresh account correctly shows "Finish Level 1..." otherwise) —
Flashcards' flip/grade/score-tracking loop and Read Practice's Level 2 word drill (reveal,
romanization, meaning, audio, grading) both work end-to-end. `npm run build` clean; all 28 new
audio files (16 words + 12 phrases) generated successfully via the existing pipeline and
`GOOGLE_API_KEY`.

**Mid-task color detour, same conversation**: user flagged the Home page's Quick Start buttons —
"Writing Quiz" and "Read Practice" had both ended up red (one inherited an earlier override, the
other's default Amharic red happened to be a similar hue) and "Flashcards" was still literally
blue, never themed for Arabic at all. Fixed so all four are distinct colors from the real pan-Arab
palette. User then flagged the resulting black/gray buttons as "bland" next to the vivid green/red
— warmed them into bronze/leather-black and parchment/champagne-silver gradients instead of flat
desaturated gray, landing on something that reads as designed rather than just colorless.

**Not done / needs review**: `arabicLevelWords.js`/`arabicPhrases.js` are Claude-drafted content in
a language Claude doesn't speak natively — same caveat as the alphabet data, arguably more
important here since real words/phrases are easier to get subtly wrong than a fixed alphabet. Worth
the user's review before treating this as more than a technical proof the feature works.

---

### 2026-09-13 (cont'd 2) — Double-voice audio bug: React StrictMode double-firing + a missing supersession check
User: "when i press the first lesson it plays alif in both male and female voice." Reproduced and
diagnosed with a Playwright test that monkey-patched `HTMLMediaElement.prototype.play` and
`speechSynthesis.speak` before navigating into Lesson mode's first screen — saw exactly one
`REJECTED (AbortError)` and one `RESOLVED` for the same `alif_1.mp3` file, plus a `speak()` call
riding along with the rejection.

The actual mechanism: `main.jsx` wraps the app in `React.StrictMode`, which deliberately
double-fires effects on mount in dev to help surface exactly this class of bug. `LessonMode.jsx`'s
`IntroStep` has a plain `useEffect(() => playCharAudio(...), [currentChar?.id])` with no cleanup,
so it fired twice for the same character on mount. The first call's `new Audio(path).play()` got
interrupted mid-flight when the second call's `currentAudio.pause()` ran (every `play*Audio`
function pauses whatever's currently playing before starting its own) — that rejects with an
`AbortError`, which `audio.js` was treating as "the file must be missing" and unconditionally
falling through to the speech-synthesis fallback. So the *first* (already-superseded) call spoke a
browser TTS voice while the *second* call's real recording played on top of it: two voices, one
character.

This exact "local file → TTS fallback on any error" shape existed identically in eight different
functions in `audio.js` (`playCharAudio`, `playPhraseAudio`, `playNumberAudio`, `playWordAudio`,
`playSentenceAudio`, `playSentenceWordAudio`, `playDialogueLineAudio`, `playStoryPageAudio`) — all
equally susceptible, not just the one the user happened to hit. Fixed all eight at once with a
shared module-level `playToken` counter: `beginPlayback()` bumps it and every function checks
`isCurrentToken(token)` before actually speaking via the fallback, so a superseded call detects
it's stale and stays silent instead of piling a TTS voice on top of whatever the newer call is
doing. Re-ran the same instrumented Playwright test afterward: the `AbortError` still happens
(StrictMode still double-fires, which is fine — that's how React dev mode is supposed to work) but
the `SPEAK` call is gone. `npm run build` clean.

---

### 2026-09-13 (cont'd) — Real data bug: alif's "Final" form wasn't actually a final form
Follow-up in the same conversation, prompted by the user actually looking closely at the chart
they'd just asked for: "why is it that the final ا doesnt connect to the letter before it like the
other isolated letters do." Checked, and they were right — `alif`'s row in `arabic.js` had
`forms([1, 'ا', 'ā'], [4, 'ا', 'ā'])`, i.e. the Isolated and Final forms were the literal same
codepoint, so the chart rendered two identical glyphs instead of Final's actual connected-hook
presentation form. Checked the other 2-form ("doesn't connect forward") letters — د ذ ر ز و — and
they all correctly used a distinct final-form glyph already; only the alif-family rows (`alif`
itself, plus the hamza-seated `alifHamzaAbove`/`alifHamzaBelow`/`alifMaddah`) had this bug, four
rows out of the whole alphabet.

Fixed using the exact method the file's own header comment already prescribes for every
presentation-form glyph in it — Python's `unicodedata.lookup('ARABIC LETTER ... FINAL FORM')`,
never hand-typed, specifically to avoid this class of mistake: ﺎ (U+FE8E) for alif, ﺄ (U+FE84) for
alifHamzaAbove, ﺈ (U+FE88) for alifHamzaBelow, ﺂ (U+FE82) for alifMaddah. Then wrote a quick
Node one-liner to check every row in `ARABIC_ROWS` for duplicate glyphs across different orders —
the general shape of this bug — rather than assuming these four were the only instances; came back
clean, confirming they were. Verified with a cropped Playwright screenshot that the Final-form
chart cells now show the connecting hook, visually distinct from Isolated. `npm run build` clean;
no audio regeneration needed since `getAudioText()` keys off `row.baseName`, not the per-form
glyph, so the already-correct audio text ("ا"/"آ", no added vowel) was never affected by this bug.

This is exactly the kind of thing flagged as still-needed in STATE.md's known-gaps list (arabic.js
not yet reviewed by the user for accuracy) — good confirmation that continuing to spot-check as
features get built is finding real, fixable bugs, not just a formality to eventually clear.

---

### 2026-09-13 — Full alphabet chart made language-aware
User: "make the arabic chart now" — the last remaining Amharic-only piece of the core learning
flow (Dashboard was fixed a few sessions ago; this was the one still explicitly hidden for Arabic
rather than built, per the "Chart peek button" note from that session).

`FullChart.jsx`/`ChartModal.jsx` now take a `language` prop and resolve everything via
`getScript(language)` the same way every other mode already does. The one real design wrinkle:
Amharic's supplementary rows split into two *named* categories (labiovelar/archaic, each with its
own explainer text and info-toggle), but Arabic's hamza-seat rows are just one undifferentiated
"Extended" group — no clean way to force both shapes through one generic interface without either
losing Amharic's category labels or inventing fake categories for Arabic. Branched once on
`script.id === 'amharic'` for the existing dual-category rendering, added a generic
single-category path (driven by a new `EXTENDED_INFO` string on Arabic's `scripts.js` entry) for
anything else. Removed the `language === 'amharic'` restriction on the in-quiz "Chart peek" button
in `QuizMode.jsx`/`LessonMode.jsx` now that the component underneath it actually works for Arabic.

Verified with Playwright: full Arabic chart across all 7 levels plus the hamza "Extended" section
(with its info box actually opening), the in-quiz Chart-peek modal opening mid-Arabic-quiz and
correctly highlighting the just-answered character, and Amharic as an exact functional regression
(one deliberate copy change: the title generalized from the hardcoded "Full Fidel Chart" to
`Full {script} Chart`). `npm run build` clean.

---

### 2026-09-10 (cont'd 3) — Arabic character audio: generated, all 113 files
User asked "how are we gonna teach short vowels" — surfaced that `arabic.js`'s `DIACRITICS`
reference content isn't rendered anywhere in the UI yet, unlike Amharic's `PUNCTUATION` (only shown
in Read mode/Numbers, neither of which exist for Arabic). Recommended a small non-quizzed explainer
in Learn Mode once there's real vocabulary to hang it on; user redirected to "add audio first" —
picking up the other big open gap from two sessions ago instead.

The real design question before writing any code: what should a letter's audio *say*? A bare
Arabic consonant alone isn't pronounceable the way Amharic's fidel characters are (each fidel glyph
already IS a full syllable) — asked the user directly rather than guessing, since re-recording 113
files after picking wrong would waste real API calls. Confirmed: consonant + short fatḥa vowel
(e.g. ب → "ba"), matching the app's existing phonetic-sound framing ("what sound does this
character make?") over reciting traditional letter names ("bāʼ") or feeding TTS a bare consonant
with unpredictable results.

Put the text-construction rule in exactly one place — `getAudioText(row)` in `arabic.js` — so the
generation script and the client's browser-speech fallback can never say different things for the
same letter. Since every positional form of one letter sounds identical, all 4 of a row's forms
share one recording (simplest to just generate 4 identical files under the existing
`{rowId}_{order}.mp3` convention than restructure the lookup path for a de-duplication that saves
nothing but API calls).

Threading `language`/`audioText` onto every char object took more file-touching than expected:
`getAllChars()` in both `fidel.js`/`arabic.js` stamps them now, but three places hand-build
char-shaped objects instead of going through `getAllChars()` (`LearnMode.jsx`, `LessonMode.jsx`'s
`IntroStep`, `WritingPractice.jsx`'s `WritingProgressGrid`) and needed the same two fields added
manually. `src/utils/audio.js`'s `playCharAudio` used to always assume an Amharic voice for its
browser-speech fallback (a real bug, not just missing content — Arabic would have spoken through
whatever `am-ET` voice happened to be installed); generalized the single `_amharicVoice` cache
variable into a `Map` keyed by language so resolving Arabic's voice can't clobber Amharic's, kept
`resolveAmharicVoice()` as a thin wrapper so none of the other Amharic-only `play*Audio` functions
(phrases/numbers/words/sentences/dialogues/stories) needed to change.

`scripts/find-missing-audio.js` turned out to never have covered character audio at all for either
script — it only ever checked phrases/sentences/dialogues/stories/words; Amharic's 231+27 character
files existed from some earlier one-off process not tracked by this pipeline. Added a characters
section for both scripts (Amharic as a safety net going forward, confirmed 0 missing — nothing
regressed; Arabic as the actual point, 113 missing). Generalized
`scripts/generate-missing-audio.js` to pick its Google Cloud TTS voice per-entry (`am-ET`/`ar-XA`)
instead of hardcoding Amharic's.

Then actually ran it — the `GOOGLE_API_KEY` already sitting in `server/.env` for the live
sentence-generator feature worked against the plain TTS endpoint too, no new credential needed.
All 113 files generated successfully on the first pass. Verified in the running app via Playwright
that tapping a sound icon in Arabic Learn mode actually fetches and plays the new local MP3
(`HTTP 206` on `/audio/alif_1.mp3`, not falling through to browser speech). Can't personally verify
pronunciation quality — flagged for the user to spot-check, same as the still-unreviewed
`arabic.js` letter/romanization data itself. `npm run build` clean; the 113 new files are untracked
in git, same as any new content batch, ready for the user to review and commit.

---

### 2026-09-10 (cont'd 2) — Arabic mode gets its own color theme instead of Ethiopia's
User: "make sure ui is more arabic than ethiopian like the colors." Investigated where the
Ethiopian-ness actually lived in the CSS before touching anything — turned out to be worse than
just "the buttons are green": Dashboard's hero flag-stripe, all four stat-card top borders, the
unlocked-level-card accent border, and the level progress-bar gradient were all **literal Ethiopian
flag hex codes** (`#078930`/`#FCDD09`/`#DA121A`/`#0F47AF`) written directly into those CSS rules,
not going through any theme variable at all — so the earlier `.lang-arabic` class (added two
sessions ago, at that point only overriding `--fidel-font`) had no hook to catch them even if it
had tried. Also found the header's 🇪🇹 was a hardcoded literal in the JSX, not derived from the
active script at all.

Pulled every one of those hardcoded hex values into new `--flag-1`/`--flag-2`/`--flag-3`/`--flag-4`
variables (Amharic's `:root` defaults are exactly the old values, so no visual change there),
added a real Arabic palette under `.lang-arabic` (deep teal + gold + maroon, deliberately not a
green/gold/red variant of the same flag — chosen to read as its own thing, not "Ethiopia's colors
on different letters"), and extended `.lang-arabic` to also cover `--primary`/`--primary-light`/
`--primary-dark`/`--green`/`--green-light`/`--accent`/`--gold`/`--gold-light` — the actual brand
variables that drive buttons, nav-active states, and headers throughout the whole app, not just
Dashboard. Moved the `.lang-{language}` wrapper class from individual page divs up to the outer
`.app` shell so the header and nav bar are covered too (they'd never been wrapped in it before,
since it was only ever meant for the font override on content pages). Header's flag is now
`SCRIPTS[activeLanguage]?.flag` (added a `flag` field per script two sessions ago for the
first-run picker, reused here) instead of a hardcoded 🇪🇹. The two Quick-Start buttons that still
show in Arabic mode (`btn-eth-green`/`btn-eth-yellow` — Lesson/Writing Quiz) had literal hardcoded
gradients too, so those got a direct `.lang-arabic` override rather than a variable (only 2 of the
4 `btn-eth-*` variants ever render outside Amharic, not worth generalizing further).

Verified with Playwright across header, nav, Dashboard, Learn, and Quiz — full reskin lands
correctly when Arabic is active (teal header/nav, teal-gold-maroon stat cards and flag stripe,
🇸🇦 in the header), and switching back to Amharic reproduces the original look exactly (confirmed
by screenshot comparison, not just build passing). `npm run build` clean throughout.

---

### 2026-09-10 (cont'd) — Dashboard made language-aware, closing the Lesson-mode gap as a side effect
User asked to "update home page" — clarified into "make it language-aware": Dashboard and
`LevelCard.jsx` were the last pieces of the core learning flow still hardcoded to `fidel.js`
directly (everything else — Learn/Quiz/Write/Lesson — had already been made script-aware two
sessions ago). Both now take a `language` prop and resolve via `getScript(language)`, same pattern
as everywhere else: stats, highest-unlocked level, the levels list, and each card's rows/glyphs/
progress all switch correctly.

The Quick Start row's "Read Practice" and "Flashcards" buttons, and each level card's "Read"
button, all point at Amharic-only content (`LEVEL_WORDS` word drills, Common Phrases) with no
Arabic equivalent — hid them under `language === 'amharic'` rather than leaving them pointing at
the wrong script's data.

Noticed while doing this that it incidentally fixes a gap flagged at the end of the last session:
"Lesson mode has no nav entry point for Arabic." That was true because Dashboard's "Continue
Lesson" CTA computed its target level off `getHighestUnlockedLevel(progress, 'amharic')`
unconditionally — once Dashboard reads the *active* language instead, that same button naturally
sends the user into `LessonMode` with `language="arabic"` when Arabic is selected. No dedicated
fix needed; confirmed by actually clicking through it in Playwright rather than just assuming.

Also swapped the hero subtitle from a fixed "Learn the Ethiopian script..." to
"Learn the {script.shortLabel} script...", and made the footer's character-count line
script-derived (added a small `isExtendedRow()` helper since fidel.js flags extended rows via two
separate booleans — `archaic`/`labiovelar` — while arabic.js uses one `extended` flag; normalized
rather than special-cased). Verified with Playwright both ways: Arabic Dashboard shows Arabic
levels/stats/copy correctly, and switching back to Amharic reproduces the exact same UI as before
this change. `npm run build` clean.

---

### 2026-09-10 — Arabic progress now syncs to the cloud (schema + routes), pending a production migration
User picked "backend/cloud sync" as the next gap to close, out of the four left open at the end of
the previous session (audio, cloud sync, Lesson-mode entry point, content review).

Read `server/routes/progress.js` and `server/routes/writingProgress.js` closely first rather than
assuming the plan's original shape was still right. Two findings changed the approach from what
the original plan sketched:
- `writing_progress` turned out to need **no backend changes at all** — it's already a flat
  `{ [charId]: state }` table with no per-language logic anywhere client-side, and Arabic/Amharic
  char ids are already namespaced apart (`alif_1` vs `ha_1`, never collide) by deliberate design
  from the very first Arabic session. Confirmed by reading `src/utils/writingProgress.js` in full
  before touching anything.
- `user_settings` widening its primary key to `(uid, language)`, as the plan suggested, would have
  duplicated genuinely global fields (`audio_enabled`, streak, `phrase_test_passed`) across a row
  per script for no reason — those aren't per-script state. Used a `highest_unlocked_levels JSONB`
  column instead (a `{language: level}` map), keeping the existing `highest_unlocked_level` int
  column meaning "the default language's level" — this also directly mirrors the
  `getLangHighestField` split already built client-side (bare field for the default language,
  derived-by-name field for everyone else), which stayed a live design thread from the "shouldn't
  there not really be a default" conversation two sessions ago.

`char_progress`/`phrase_progress`/`number_progress`/`reading_progress` each got a `language TEXT
NOT NULL DEFAULT 'amharic'` column and a widened PK — written as idempotent `ADD COLUMN IF NOT
EXISTS` + a `DO $$` block per table that only runs the PK swap if it hasn't already happened
(checked via the existing constraint's column count), matching this project's no-migration-
framework, always-safe-to-re-run convention for `schema.sql`. Verified by actually running it
twice against local Postgres — first run backfilled all 230 existing rows with `language='amharic'`
correctly (zero data loss, confirmed by row count), second run was a clean no-op.

Rewrote `server/routes/progress.js`'s GET/PUT to bucket by that `language` column, translating to
and from the client's `chars`/`${lang}Chars` field-naming convention via regex-matched helper
functions rather than hardcoding `'arabic'` by name anywhere — a third script needs zero route
changes, same design principle as the client-side `getLangCharsField`. Confirmed no changes were
needed in `src/utils/firebase.js` at all: the client already sends its whole progress object
(including `arabicChars` when present) on every save, so the gap really was entirely server-side.

Verification needed real auth, so rather than fake a JWT, spun up a genuinely separate local stack
for this: backend on port 3099 (`CORS_ORIGIN` env var pointed at a matching frontend port) and
frontend on port 5181 (`VITE_API_URL` pointed at that backend), both against local Postgres —
deliberately isolated from the user's own dev instances already running on 5173/3001 so as not to
interfere with their session. Playwright: answered an Arabic quiz question, confirmed the resulting
Postgres row landed with `language='arabic'`, reloaded the page in the same browser context to
force a fresh GET, and confirmed the response correctly reassembled the row into `arabicChars`.
Cleaned up the test rows afterward. `npm run build` clean throughout.

**Not done yet**: the migration only ran against local Postgres. Production (Neon) still needs the
new `ALTER TABLE`/`DO` blocks run manually via the SQL Editor at console.neon.tech, then a Render
redeploy of `server/` — same two-step manual process every past schema change here has needed,
not something this session could do (no Neon/Render credentials).

---

### 2026-09-09 (cont'd 3) — First-run script picker
User asked why there wasn't a screen for picking a script on first launch, instead of just
landing silently on Amharic. Fair question — the header dropdown from the previous pass was
built to fix "get it out of Settings," not to replace onboarding. Confirmed with the user that
Arabic should be offered as an equal first-run option despite still being alphabet-only/unreviewed
(the header dropdown already lets anyone switch regardless, so this isn't really a new exposure).

Built `src/components/LanguagePicker.jsx`: a full-screen modal, one card per registered script
(`Object.values(SCRIPTS)`), each showing a representative glyph (`script.ROWS[0].baseName`, so a
future third script needs zero changes to this component) and the script's label. Picking one
reuses the same `setLanguage()` → `handleProgressUpdate` path the header dropdown already used.

The interesting part was correctly scoping *when* it shows. `makeDefaultProgress()` used to
eagerly set `settings.activeLanguage = DEFAULT_LANGUAGE`, which meant there was no way to tell "a
brand new account" apart from "an account that already explicitly chose Amharic" — both looked
identical. Removed that eager default so an unset `activeLanguage` genuinely means "never chosen."
But that alone isn't enough either: existing users from before this feature shipped *also* have no
`activeLanguage` set, and must never see this modal interrupting their session. Fixed by requiring
*both* conditions in `App.jsx`'s `onAuthChange` handler — no `activeLanguage` **and** zero real
progress signals (`chars` empty, `highestUnlockedLevel` unset, no passed phrase test) — before
showing it. Verified with Playwright against a completely fresh browser context (no
localStorage/cookies): picker appears, picking Arabic closes it and updates the header pill
immediately, and reloading the page afterward correctly does *not* show it again (persisted via
the same local-first save path everything else uses). `npm run build` clean.

---

### 2026-09-09 (cont'd 2) — Language switch moved to the header; per-language field-naming made N-script-generic
Follow-up to the wiring session below, same day. Two pieces of user feedback:

1. **"i dont want the switch to be in settings tho."** Moved it out entirely —
   Settings.jsx's whole "Script" section (added the previous session, functional
   but apparently the wrong home for something used constantly rather than a
   one-time preference) is gone. New home: a `.header-lang` dropdown button in
   `App.jsx`'s header, next to the streak/sign-in — always visible, one tap from
   anywhere. Built as a real dropdown over `Object.values(SCRIPTS)`, not a
   2-state toggle, per the very next piece of feedback.
2. **"can you design it for when we have many scripts... there shouldnt rly be
   a default no?"** Fair catch on something the first pass got wrong:
   `getLangCharsField`/`getLangHighestField` in `progress.js` special-cased
   `'arabic'` by name — meaning every future script would need its own line
   added to those two functions forever. Rewrote both generically: whatever
   `DEFAULT_LANGUAGE` is (still `'amharic'`, and still necessarily *some*
   value — existing users' saved progress has no `activeLanguage` field at
   all, so something has to be the fallback for continuity) keeps the
   original bare field names, and every other script's field name is derived
   from its own id (`` `${language}Chars` ``). Adding a third script now needs
   zero changes to those functions. Also stopped pre-seeding
   `makeDefaultProgress()` with an empty bucket per non-default script — was
   never necessary (`getCharState` already falls back to `{}`), and would've
   meant editing that object for every new script too. Separately, audited
   every call site of the progress functions that's genuinely Amharic-only
   content (Dashboard, LevelCard, FullChart, CommonPhrases, Read mode's
   locked screen, `isLevel7Mastered`/`isReadModeUnlocked`) and made them pass
   `'amharic'` explicitly instead of riding the default parameter — that
   content should stay Amharic-only even in a hypothetical future where
   `DEFAULT_LANGUAGE` itself changes, since the coupling is to the actual
   content, not to "whatever's currently the fallback."

Verified both with a fresh Playwright smoke pass: header pill shows the
active script's short label, opening it lists both registered scripts with a
checkmark on the active one, picking Arabic updates the pill and Learn mode
immediately, and Settings no longer has any language UI. `npm run build`
clean throughout.

---

### 2026-09-09 (cont'd) — Arabic language-switch wired end-to-end for the alphabet-only v1 slice
Continued straight from the architecture session above (same day, picked back up on "let's keep
working on arabic"). `src/data/arabic.js`/`scripts.js` already existed unreviewed; this pass was
the actual wiring the plan called for: threading a real `language` param through the whole
learn/quiz/write stack so switching to Arabic in Settings does something.

`src/utils/progress.js` got a `language = 'amharic'` param on every char/level function, resolving
level/char data via `getScript(language)` instead of a hardcoded `fidel.js` import. Storage splits
via two new helpers (`getLangCharsField`/`getLangHighestField`): Amharic keeps its original flat
`progress.chars`/`progress.highestUnlockedLevel` (so existing users' saved data is untouched),
Arabic gets sibling `progress.arabicChars`/`progress.arabicHighestUnlockedLevel`. Deliberately did
*not* touch `isLevel7Mastered`/`isReadModeUnlocked` — those gate Amharic-only content (Read mode,
Common Phrases Final Test) that Arabic v1 doesn't have yet. Checked `quiz.js`'s `SOUND_GROUPS`
mechanism before touching it and it turned out to need zero changes — `soundsLike()`'s
same-romanization check already correctly treats Arabic's positional forms (all 4 shapes of one
letter share one romanization) as "sounds the same," so the reverse-quiz fairness check already
works for Arabic with no new data.

Fixed the `unambiguousChars()` design flaw flagged in the plan: it used to *filter out* any
character whose romanization collided with another's, which would've emptied almost the entire
Arabic pool (every letter's 4 positional forms share one romanization by design) and fallen back
to "unfiltered" — nonsensical for a self-graded writing quiz. Changed it to dedupe by
romanization instead, keeping the lowest-`order` (Isolated) form as the one representative per
sound — a strict improvement for Amharic's existing sound-alike rows too (ሀ/ሐ/ኀ/ኸ etc. used to
get dropped from the writing-quiz pool entirely; now one of them stays).

Made `LearnMode.jsx`, `LessonMode.jsx` (all of `IntroStep`/`QuizStep`/`AudioStep`/`MatchStep`),
`QuizMode.jsx`, `WritingPractice.jsx` (`CopyMode`/`WritingQuizMode`/`WritingProgressGrid`),
`SessionSummary.jsx`, and `MatchingGame.jsx` resolve everything through `getScript(language)`
instead of importing `fidel.js` directly, threading a `language`/`script` prop down from
`App.jsx`. `App.jsx` reads `progress.settings?.activeLanguage` (Settings.jsx's toggle was already
built last session, just unread until now) and keys each mode component on
`` `${activeLanguage}-${level}` `` so a language switch fully remounts the component — simpler and
safer than trying to patch selected-row/level state in place mid-session. `handleProgressUpdate`
now branches on the answering language: always persists the correct per-language highest-level
field, but the word-drill-triggering logic below that (`LEVEL_WORDS`, the `prevHighestLevel` ref)
early-returns for anything non-Amharic, since that's Amharic vocabulary content with no Arabic
equivalent.

Narrow RTL landed as planned: a `.lang-arabic` class (applied via `lang-${language}` on each
mode's outer `.page` div) overrides the existing `--fidel-font` CSS variable — already the single
choke point for every glyph-rendering rule in `App.css`, so one override line did it — plus
`dir={script.dir}` on the actual glyph-bearing elements individually. Added `Noto Naskh Arabic` to
`index.html`'s Google Fonts link. Renamed `MatchingGame.jsx`'s hardcoded `mg-amharic` CSS class to
`mg-script` while touching that file, per the plan's callout. Also hid the Amharic-only "Chart"
peek button during Arabic quiz sessions rather than building a real per-language chart — showing
Amharic's full alphabet chart mid-Arabic-quiz would've been actively misleading, and a proper
fix is bigger than this pass's scope.

No `chromium-cli` available in this environment, so verification used a hand-rolled Playwright
script instead (downloaded Chromium via `npx playwright install chromium` first) — launched the
Vite dev server, drove it through Settings → switch to Arabic → Learn/Quiz/Write, screenshotted
each, then switched back to Amharic and screenshotted Learn/Quiz again as a regression check.
Confirmed: Arabic Learn mode shows real rows/positional-forms/romanization (ا "ā" family, correct
note text), Arabic Quiz generates correct multiple-choice rounds from the Arabic pool (including
ﺖ→"t" vs ث→"ṯ" as genuinely distinct choices, not a collision), Writing Practice's Copy and Quiz
sub-modes both render and accept strokes correctly, and switching back to Amharic reproduced the
exact same UI as before this session (same "How the 7 orders work" title, same row content) — no
regression. `npm run build` also passes clean.

Left deliberately unfinished, written up in STATE.md's "Known gaps" list rather than silently
skipped: **no Arabic audio exists yet** (no generated files, and the browser-speech fallback in
`src/utils/audio.js` is hardcoded to look for an `am-ET` voice specifically — every "play sound"
button is silently dead for Arabic right now); **Lesson mode has no nav entry point for Arabic**
(it's only reachable via Dashboard's Amharic-scoped level-card CTA, though `LessonMode.jsx` itself
is fully script-aware and would work fine if reached with `language="arabic"`); **no backend/cloud
sync** for the new `arabicChars`/`arabicHighestUnlockedLevel` fields (confirmed by reading
`server/routes/progress.js` — it's a column-mapped SQL endpoint, not a generic JSON blob, so these
new fields are silently dropped on save and never returned on load; Arabic progress only survives
in localStorage until the schema/route/firebase.js work from the original plan gets done); and
`src/data/arabic.js`'s content is **still not reviewed by the user** for linguistic accuracy.

---

### 2026-09-09 — Tigrinya shelved, Arabic chosen as a second script, architecture work started (in progress)
Explored adding Tigrinya as a second script first, since it's the closest relative to Amharic
(shares the Fidel/Ge'ez script almost entirely, just a few extra characters for
Tigrinya-specific sounds). Tested it rigorously rather than assuming it'd work: no major
commercial TTS provider supports it, and the one self-hosted option (Meta MMS,
`facebook/mms-tts-tir`) produced audio with real, audible quality problems specifically at the
isolated-letter/syllable level — the exact granularity this app's character-learning content
needs most, and the user's specific worry going in ("im just worried will the letter audios
even be right, because the short ones are usually off right") turned out to be correct on
testing. Neither of us speaks Tigrinya to catch subtler pronunciation errors either. Shelved
it — not worth building a curriculum neither of us could verify on top of TTS with a
demonstrated failure mode in exactly the place it matters most.

Asked what to try next; initially suggested Hindi/Devanagari as "similar" to Amharic. User
pushed back directly ("hindi and other indian languages have the same format as amharic?") —
right to question it. Devanagari's actually a matra/diacritic compositional system (a base
consonant glyph + separate vowel marks that attach around it), structurally different from
Ge'ez's fixed-shape-per-vowel-order system where each of the 7 vowel forms is just a whole
different glyph. Said so plainly rather than defend the original claim.

User then proposed Arabic or Cyrillic, explicit that structural similarity wasn't the point
this time ("ik theyre very much diff from amharic") — they read Arabic fluently, which solves
the same verification problem that sank Tigrinya. Picked Arabic. Given the scope (new script,
new data shape, per-language progress, RTL, DB schema), went through Plan Mode: three parallel
Explore agents mapped the actual codebase shape (`fidel.js`'s fixed-7-slot rows,
`progress.js`'s flat single-language state, `quiz.js`'s already-language-agnostic choice
builders, `WritingPractice.jsx`'s draw-and-self-grade mechanism which transfers to Arabic with
zero mechanism changes), three scope questions asked and answered (alphabet-only v1, global
toggle not a duplicate nav, narrow RTL scoped to text elements only), plan approved. Full plan
at `~/.claude/plans/mutable-greeting-flame.md` — that's the reference for the complete
remaining scope, not repeated here.

Implementation started. `fidel.js` was refactored first (fixed-7-slot `chars`/`romanizations`
arrays → variable-length `forms[]`, since Arabic's positional-form count varies 2-4 per letter
and forcing it into Amharic's fixed-7 shape made no sense) — verified structure-preserving
(same 231+27 characters, same ids) so it wouldn't touch existing users' saved progress. This
broke every other file still reading the old shape, which weren't all caught before moving on:
`Dashboard.jsx` had a **module-top-level** computation using the removed `.chars` property, so
it threw the instant the file was imported — before React rendered anything — blanking the
entire app on every single load, not just the pages that actually touch Fidel data. This is
what "why is local host not running" / "nah its still completely blank" turned out to be, after
first (correctly, but not sufficiently) fixing two unrelated zombie dev-server processes along
the way (user's recurring habit of Ctrl+Z instead of Ctrl+C — suspends the process without
releasing the port, leaves a stale listener squatting on 5173/3001 that a fresh `npm run dev`
then can't bind to). Found and fixed all six broken call sites (`Dashboard.jsx`,
`LevelCard.jsx`, `FullChart.jsx`, `WritingPractice.jsx`'s chart modal, `LessonMode.jsx`'s
`IntroStep`, `LearnMode.jsx`) by making them iterate `row.forms` directly instead of indexing
fixed slots; build passes, user confirmed the app loads correctly again.

Also authored `src/data/arabic.js` (28 base letters + positional forms) and
`src/data/scripts.js` (the amharic/arabic registry other components will resolve data
through). Mid-review, the user asked specifically to make sure hamza (ء أ إ ؤ ئ, plus alif
maddah آ) and the short-vowel diacritics (fatḥa/ḍamma/kasra/sukūn/shadda/tanwīn) were covered
too, not just the base 28-letter alphabet — both real gaps in "everything necessary to read
Arabic properly." Added both: hamza-seat letters as 6 more rows tagged `extended: true`,
reusing the exact same opt-in mechanism Amharic's archaic/labiovelar rows already use (their
seat depends on surrounding short vowels and has real exceptions, so — like archaic/labiovelar
— they're taught after the core alphabet, not folded into it); diacritics as a flat
`DIACRITICS` reference export mirroring `PUNCTUATION`'s role for Amharic (real printed Arabic
usually omits them entirely, so they're reference content, not something to gate quiz mastery
on). All presentation-form glyphs (for both the original 28 letters and the new hamza rows)
were generated via Python's `unicodedata.lookup()` against official Unicode character names,
never hand-typed, specifically to rule out subtle codepoint mistakes.

This is a mid-implementation checkpoint, not a finished feature — see STATE.md's "In progress"
section for the exact done/not-done boundary. Nothing in the UI actually switches language yet
(Settings has a picker control, nothing reads it); the remaining scope (per-language progress
storage, `unambiguousChars` dedupe fix for Arabic's shared-romanization positional forms,
component wiring, RTL/font CSS, DB migration) is unstarted. Picking this back up next session
should start from STATE.md's "In progress" section and the approved plan file, not this
narrative.

---

### 2026-09-02 — Second Stories batch (4 → 12) and two small tab-UI fixes
Continuing from the Stories feature: pulled more from the same African Storybook GitHub
markdown mirror used for the first batch, since more CC-BY/CC-BY-NC titles were still
sitting unused there before touching Bloom Library at all. Reviewed all 13 remaining
Amharic titles before picking: skipped one (a body-parts counting drill) to avoid a third
near-duplicate counting story alongside the two kept (animals, cats), and skipped one of a
duplicate pair (two separate translations of the same "I Love to Read" story, kept the
better-flowing one). First pass landed on 7: a spread from simple picture-book Q&A to two
richer folktales (a wise-man riddle story, a clay-daughter-comes-to-life story) to round out
the difficulty range next to the existing Young Abera.

Two of those seven needed the same care Young Abera needed: the Amharic translation isn't a
literal copy of the English edition. "The Wise Man"'s closing line is a completely different
Amharic proverb than the English version's ("a child may run but never outruns his father"
vs. the English's "shoulders never grow taller than the head") — translated the Amharic
proverb as written, not the English one. "Askale"'s title character is renamed entirely from
the English original's "Akatope" — same fix, translate what's actually on screen.

User asked for one more right after. Reviewed the last 4 unreviewed titles (a kindness-vs-
pride fable with a fairly dark ending, a folk-religious reconciliation story, a comedic
greedy-man tale, a father's-drinking-problem story with a redemptive ending) and picked the
comedic one, "Greedy Kinde": a man tries to attend two feasts in one day, keeps shuttling
between villages guessing wrong about which one has started serving, and ends up missing
both, first genuinely lighthearted/no-heavy-content story in the set, versus the other three
candidates which all touch something heavier (death, family drinking problems). The other
three are still there for a future batch that wants more range, not excluded for quality or
licensing reasons. 81 new audio files generated across both rounds through the existing
pipeline, `find-missing-audio.js` confirms 0 missing.

Separately, fixed two small things reported against the current Passages tab (which had been
restructured into Stories/Dialogues sub-tabs by a change outside this conversation,
`f5f91b4`, discovered mid-session by reading the file fresh rather than trusting stale
memory of an earlier structure): the top-level "Passages" count was combining Stories +
Dialogues into one fraction, which a non-heritage-speaker user could never complete since
Stories is heritage-speaker content by design — changed to count only Dialogues, same
treatment the Sentences tab already gives its own optional "Generate your own" content. And
the Stories/Dialogues sub-tabs were using the exact same solid-pill style as the primary
Sentences/Passages tabs, making the two rows look like equal siblings instead of a tab and
its sub-view — restyled the sub-tabs as a compact segmented control (light track, small
active chip) instead.

**Lesson for next time**: this file (`SentenceReader.jsx`) had drifted substantially from
what these notes described — sub-tabs added, the admin unlock button removed, the lock
gate reworked to a level threshold, generated-sentence word audio switched from browser
`speechSynthesis` to a real backend TTS call — none of it logged here at the time it
happened. STATE.md/LOG.md are supposed to prevent exactly this "worked from stale memory"
problem; when a session's edits land somewhere STATE.md describes differently than the
actual file on disk, that's a signal to re-read the file before touching it, not trust the
notes over the code.

### 2026-07-31 — Fixed ፕ (and the rest of the ፐ row) never appearing in Writing Quiz
User reported ፕ specifically never once appearing across 10-15 writing quiz sessions despite
being at 184/258 mastered and other Level 7 letters showing up fine. Root cause:
`WritingPractice.jsx`'s `unambiguousChars` filters out any character whose romanization
isn't unique across the active pool, and ጰ (Level 6, "ppe" row) and ፐ (Level 7, "pe" row,
where ፕ lives) had **identical romanization strings for every single order** —
`['pä','pu','pi','pa','pe','p','po']`, verbatim, on both rows. Once both levels are active
together (true for essentially any real user past Level 6), all 7 characters of the ፐ row
silently drop out of Writing Quiz forever, not intermittently — confirmed empirically with a
direct script against the real data (`unambiguousChars` over the full Level 1-7 pool: pe-row
survivors = 0/7 before the fix).

Every *other* historically-merged-sound pair in this app (ሀ/ሐ/ኀ/ኸ, ሰ/ሠ, ጸ/ፀ, አ/ዐ) already has
genuinely distinct romanization spellings specifically to avoid this — confirmed by running
the same check across all of them, 7/7 survive on every one. ጰ/ፐ was the sole pair that never
got this treatment, apparently just missed when the data was authored. Fixed by giving ጰ the
same dot-below ejective marking this file already uses for other ejectives (ጠ→`ṭ`, ጸ→`ṣ`):
`['p̣ä','p̣u','p̣i','p̣a','p̣e','p̣','p̣o']` in `src/data/fidel.js`.

That romanization collision was also the *only* thing stopping `quiz.js`'s audio-quiz mode
from unfairly asking a learner to distinguish ጰ and ፐ by ear (they're genuinely
indistinguishable in modern pronunciation, per the row's own note) — `pickReverseChar`'s
`soundsLike` check falls back to an explicit `SOUND_GROUPS` list for pairs whose romanization
text doesn't already match, and `['ppe','pe']` had never been added there since it didn't
need to be. Added it, so removing the accidental romanization-collision protection doesn't
introduce a new, opposite bug in audio quiz. Verified both directions: Writing Quiz pool now
includes all 7 ፐ-row characters (script-level check), audio quiz still never selects a
ppe/pe character across 500 sampled picks from the full alphabet (unchanged from before).

Updated the `feedback_romanization` auto-memory, which had documented the old (wrong)
assumption that quiz.js's ambiguous-char filtering already handled this pair — it only
handled it for audio quiz, and only by coincidence.

### 2026-07-31 — Fixed silent per-word audio on generated sentences
User reported tapping a word in a generated sentence "doesn't work." Narrowed it down (asked
the user to describe the symptom precisely rather than guessing) to: the meaning reveals
fine, just no audio plays. Root cause: `SentenceCard`'s per-word tap handler
(`SentenceReader.jsx`) always calls `onRead()` then the audio callback then `setRevealed`,
so the reveal toggle was never actually blocked — the audio callback itself
(`speakAmharicText` in `audio.js`) was the broken part. It relies purely on the browser's
built-in `speechSynthesis` finding an installed Amharic voice, with no fallback; curated
sentences don't hit this because their per-word audio tries a real pre-generated MP3 file
first and only falls back to browser TTS if that's missing, but generated sentences have no
such file (the words are dynamic, can't pre-generate at build time), so they went straight
to the unreliable fallback-only path and failed silently on any browser/OS without an
Amharic voice installed.

Fixed by adding a real backend TTS path instead: `POST /generated-sentences/word-audio` in
`server/routes/generatedSentences.js` (auth-gated via the router's existing `requireAuth`
mount, no rate limiter — matches the existing `/:id/audio` sibling endpoint's precedent,
TTS calls are cheap per that route's own comment) calls the same `synthesizeAmharic` the
full-sentence audio already uses, taking raw text rather than a saved-sentence id so it
works for the ephemeral not-yet-saved preview too, not just saved ones. Client:
`fetchGeneratedWordAudio` in `firebase.js`, wired into both `SentenceCard` usages in
`SentenceReader.jsx` (live preview + saved list) in place of `speakAmharicText`.

Verified end-to-end against the real running backend (not mocked) — real Gemini generation,
tapped the first word, confirmed exactly one `word-audio` request fired with the correct
word text and got back a real 200 response with a real ~14KB base64 MP3.

### 2026-07-28 — Corrected Read mode's gate threshold: Level 5 → Level 6
The user asked why Level 5 specifically, which exposed that the number had never actually
been derived from data — just a gut "5 of 7 feels like most of the way" call. Went back and
counted real character distribution per level (`getLevelChars`/`getAllChars` in
`fidel.js`): 231 core characters across the 7 levels (35/35/35/28/35/35/28). Also had to
correct a bigger misunderstanding first: "reached Level N" means Level N is *unlocked*, not
mastered — unlocking only requires ~85% mastery of the *previous* level
(`LEVEL_UNLOCK_THRESHOLD` in `progress.js`), so Level N itself could have zero engagement at
that point. Redoing the guarantee at 85% (not 100%) of prior levels: Level 5 reached only
guarantees ~49% of the alphabet mastered, well under "most of it" like the locked-screen
copy claimed; Level 6 guarantees ~62%; Level 7-reached (not the old full-mastery gate) would
guarantee ~75% but sits close enough to the original requirement to barely loosen anything.
Moved `READ_MODE_MIN_LEVEL` in `src/utils/progress.js` from 5 to 6 as the real middle
ground, updated the locked-screen copy in `SentenceReader.jsx` to match, verified live via
Playwright that Level 5 is still locked and Level 6 unlocks correctly.

### 2026-07-28 — Closed the loop: removed the Final Test's own attempt-gate too
Picked back up the question left open in the entry below ("should the Final Test's attempt
gate come off too, now that it doesn't unlock anything"). Reframed it by asking what the
Final Test's purpose even still was, now that it doesn't gate Read mode: concluded it's
still worth keeping as a feature — a mixed-format (multiple-choice + matching) comprehensive
review across all learned phrases, with pass/fail scoring and per-level high-score tracking,
genuinely different from Browse/Flashcard/Type's topic-drilling format, not redundant.

But once its role is "another practice mode" rather than "the gate," it was the odd one out:
Browse/Flashcard/Type are all available from Level 2 onward, ungated, while Test alone still
required full `isLevel7Mastered`. Removed that gate (`testUnlocked` check deleted from
`CommonPhrases.jsx`, `MODES` always includes the test tab now) for consistency with its
siblings — it already scopes its own content to `getUnlockedPhrases(highestLevel)`, so an
early attempt is just a smaller/easier version of the same test, not exposure to content
beyond what's been taught, same mechanism that made Read mode's Level-5 gate safe to reason
about. Also deleted the now-stale "master Level 7 letters to unlock the Final Test" hint
text. Verified live (Playwright, Level 2 progress) that the Final Test tab appears and opens
correctly with a smaller 15-question pool instead of the full 86, no crash.

### 2026-07-28 — Reversed course again: Read mode's "no gate" was an overcorrection, landed on a level-based partial gate instead
Immediately re-examined the "removed entirely" decision from earlier the same session
(entry below) after the user asked "are you sure that was the right call." On reflection,
the argument that won ("illegible content gives the same signal a hard block would, so the
gate wasn't protecting anything") proved too much: it would justify removing the
level-progression gates too, which nobody was arguing for, and it didn't distinguish
between two very different people — a brand-new Level-1 user (Read is guaranteed useless
for them, decoding ability is the actual bottleneck regardless of whether they already know
the spoken vocabulary) and someone most of the way through the levels who just doesn't want
to grind the last stretch before trying real content. Full removal served the second
person fine but made the page pure noise for the first, which is most first-time users.

Landed on a partial gate: `isReadModeUnlocked` back in `src/utils/progress.js`, now meaning
"reached Level 5 of 7" (`READ_MODE_MIN_LEVEL`), checked via `getHighestUnlockedLevel` —
deliberately **not** re-coupled to the Common Phrases Final Test the way the original gate
was. That original coupling (Read mode ← Final Test ← Level 7 mastery) was itself
questionable in the same conversation (see "so should we get rid of the gate for the final
test too?" below), and character-decoding progress is the more direct signal for "can this
person plausibly use Read mode" than a vocabulary test is anyway. `SentenceReader.jsx`'s
`LockedScreen` came back too, simplified from the original (no checklist, no admin
unlock/relock bypass) since there's no discrete action to complete this time, just normal
leveling. Nav's lock icon (`nav-locked`/`isReadLocked`) came back as well, this time
actually meaningful again since there's a real gate behind it.

Along the way, caught a real bug the first "remove the gate" pass had introduced and not
noticed: `CommonPhrases.jsx`'s Final Test pass/fail screens still said "Read mode
unlocked!" and "you need 85% to unlock Read mode" — both already false once Read's gate was
removed, and still false now that Read's gate doesn't reference the Final Test at all.
Fixed the copy to just describe the test result, no Read mode mention.

Also flagged, but explicitly left open, a related question: should the Final Test's own
*attempt*-gate (`isLevel7Mastered` required to even try it, in `CommonPhrases.jsx`) also
come off, now that passing/failing it no longer unlocks anything? Established that the test
already scopes its content to `getUnlockedPhrases(highestLevel)` and tracks high scores
per-level (`phraseTestHighScores[highestLevel]`), so removing that gate wouldn't expose
early learners to content beyond their level — mechanically low-risk. The only real
downside found: `phraseTestPassed` is a permanent flag, so passing an early, easier-scoped
attempt would permanently swap the tab label from "Final Test" to "Test," which is a minor
cosmetic mismatch with the "final" framing, not a functional problem. Not resolved yet —
next session should pick this back up rather than re-deriving it.

### 2026-07-28 — Reversed course: removed Read mode's gate for real, split Passages into sub-tabs, fixed Lesson mode's silent no-op progress bug, fixed scroll-on-navigate
Picked back up the "should Read even be gated" question from the entry below, which had
concluded "not worth it" and shelved the idea. Re-argued it from a different angle this
time: someone who can't read the script yet gets real negative feedback from the illegible
content itself the moment they open Read (can't understand it, gets nothing, leaves) — the
same practical outcome as being blocked, except more honest. The hard gate wasn't
protecting anyone from anything the content wouldn't already teach them by being
illegible. This argument held up where the placement-test ideas in the earlier entry
didn't, so this time it actually got built: `LockedScreen` in `SentenceReader.jsx` deleted,
`isReadModeUnlocked`/`readUnlockedByAdmin` removed from `progress.js`, admin unlock/relock
buttons gone. Verified live via a scripted Playwright run (no chromium-cli available in
this environment, so installed Playwright straight into the scratchpad directory) that a
fresh guest can open Read and see real content instead of the lock screen.

Kept, then also cut, the nav's lock-icon/dimmed treatment on the Read tab as a "milestone"
indicator — reasoned initially that it had gamification value even with the hard block
gone, but on reflection a padlock icon still tells an unprepared user "you can't use this,"
which undoes the entire point of removing the block (they just won't click it). Removed
`isReadLocked`/`nav-locked` too. **The Common Phrases Final Test gate itself is untouched
and still real** — still requires `isLevel7Mastered` to even attempt the test; only Read
mode's *own* separate gate on top of that is gone.

Split the Passages tab into "Stories" and "Dialogues" sub-tabs (`passagesSubTab` state)
before adding any new stories, at the user's request to fix layout before content so new
stories land in their final home in one pass. Prompted by a worry that Stories (currently
4, but the Bloom Library catalog scoped out earlier this week has 48+) would eventually
crowd out Dialogues (fixed at ~12) in the old single stacked-scroll layout. Considered and
rejected just reordering (put the small stable section first) since that only protects one
side and just relocates the burial problem instead of solving it — sub-tabs give both
sections their own space regardless of how long either list gets. Went through two rounds
of layout polish after the user flagged the result looked "kinda odd": first pass moved the
bookmark filter to its own right-aligned row (was sharing a row with the tabs, looked like
a third tab), which fixed the label issue but broke width alignment between the sub-tabs
row and the tab row above it; user picked "icon-only, end of the tab row" from a set of
options for where the bookmark toggle should live, which then needed a matching-width fix
(`margin-right` on `.read-subtabs`) so the sub-tabs' right edge lines up with "Passages"
above it instead of overhanging past it to match the icon button's edge.

Also fixed two bugs found along the way, unrelated to the gate work: (1) `LessonMode.jsx`'s
`QuizStep`/`AudioStep` accepted an `onProgressUpdate` prop but never called it — a full
"Lesson complete!" run recorded nothing anywhere (not mastery, not admin stats, not even
locally), because it was surfaced by a "does lesson progress show in admin" question that
led to actually reading the component. Fixed by wiring `recordAnswer`/`onProgressUpdate`
into Quiz/Audio the same way `QuizMode.jsx` does. Deliberately did **not** wire `MatchStep`
in too — `MatchingGame.jsx` only returns one aggregate `errors` count per round with no
per-character attribution, and with only 4 pairs the last match is always forced (zero
recall signal), so it can't cleanly feed the per-character net-score system the way
Quiz/Audio's independent multiple-choice questions can. (2) Navigating between pages never
reset scroll position, since there's no router and page switches are just a React state
change — `window.scrollTo(0, 0)` added at the top of `navigate()` in `App.jsx` fixes it
app-wide, not just for Read (where it was first noticed because the page is long).

### 2026-07-27 — DIALOGUES cleanup (15→12) and renamed the tab to "Passages"
User asked for the same treatment DIALOGUES that SENTENCES got earlier this session (35→40:
audit for repetitive templates, consolidate near-duplicates, land on a clean number), plus
renaming the tab since it now holds Stories too, not just dialogues.

Ran the same kind of audit as before: computed phrase-id coverage and per-dialogue phrase
frequency across all 15. Confirmed all 86 taught phrases are covered somewhere between
SENTENCES and DIALOGUES combined (0 gaps), but frequency counts exposed the same shallow-
template problem the original 35 sentences had, at dialogue scale: `selam` appeared in
11/15 dialogues, `ameseginalehu`/`minim_ayidelem` (thank you / you're welcome) in most of
them as an identical closing pair, and 5 dialogues (`dial_hotel`, `dial_minibus`,
`dial_around_town`, `dial_cinema`, `dial_market`) were all structurally the same "is X
near/far?" Q&A chain with just the noun swapped.

Consolidated those 5 into 2 richer ones (`dial_directions`, `dial_errands`), kept the other
10 largely as-is content-wise, and deliberately varied every dialogue's opening/closing so
the boilerplate wrapper doesn't dominate: farewell (ደህና ሁን) reserved for the 4 dialogues
genuinely about parting from someone, every other dialogue closes on something specific to
its own scene (እግዚአብሔር ይመስገን, ችግር የለም, እንሂድ, ቶሎ ሂድ, ቻው), no repeats. ሰላም-openers dropped
from 11/15 to 6/12. This was a real vocabulary-imposed ceiling, not an aesthetic choice
alone: the taught vocabulary only offers a handful of verb-like constructions (ቅርብ/ሩቅ ነው,
ጥሩ ነው, ስንት ነው, a short list of taught verb-phrases), so some structural repetition across
dialogues is unavoidable, same as it was for SENTENCES. The fix is capping how many
dialogues lean on the same construction as their *entire* structure, not eliminating the
construction itself.

Landed on exactly 12 (a clean, round number, matching what was asked for even though it went
down rather than up like SENTENCES did — the user explicitly said the count could change
either direction as long as it landed clean). `validate-reading-vocab.js` passes at 0
flagged on the new set. Deleted 39 stale audio files for the 5 removed dialogue ids, generated
20 new ones for the 2 new ids via the existing pipeline.

Separately, renamed the tab from "Dialogues" to "Passages" (`SentenceReader.jsx`'s `tab`
state value, `'dialogues'` → `'passages'`) since it now contains both the Stories section and
the curated dialogues — "Dialogues" wasn't accurate anymore once Stories was added under the
same tab. The `DIALOGUES` data export name and its own "Practice dialogues" sub-section label
didn't need to change, since those still correctly describe just that one part of the tab.

### 2026-07-27 — Discussed, then shelved, loosening the Final Test / Read Mode gate
User asked whether Final Test/Read should really require full sequential mastery of
levels 1-7 (`isLevelUnlocked` chain + `isLevel7Mastered` in `progress.js`), worried it's
too much friction for someone who already knows how to read Fidel but is rusty and just
wants practice, without grinding through 7 levels of letter drills they don't need.

Talked through a few approaches and each fell apart under scrutiny:
- A single one-shot placement test spanning all levels: rejected, too gameable (a
  level-6 user could fluke through level-7 questions via guessing and get marked
  "mastered" without ever really learning those characters).
- Removing the sequential unlock but keeping the existing per-character net-score bar
  (≥5 net reading / ≥3 net writing) aggregated across *all* characters instead of just
  level 7: fixed the gameability problem and the "level 7 alone isn't a real literacy
  proxy" problem, but then the user pointed out it doesn't actually reduce anything —
  same total number of correct reps required either way, just reordered, so it wouldn't
  actually help the persona it was meant for.
- A stricter-but-shorter placement test (fewer reps required, but perfect/near-perfect
  accuracy demanded, production-based not multiple-choice) would be a genuinely
  different tradeoff and could work, but only for a fairly narrow persona.

Landed on: not worth building. If someone already reads Fidel fluently and just wants
rust-shaking practice, they have far better options than this app (native content, news,
etc.) — this app's value prop is structured from-scratch character drilling, not a
practice surface for people who already know the script. Building a bypass for a persona
unlikely to pick this tool as their primary practice destination isn't worth the
complexity. **No code changed** — gate stays exactly as it is
(`isLevelUnlocked`/`isLevel7Mastered`/`isReadModeUnlocked` in `src/utils/progress.js`).
If this comes up again, start from "does a real user actually hit this friction" rather
than re-deriving the design space from scratch.

### 2026-07-27 — Corrected: Stories do include English translations after all
The story entry directly below says stories deliberately have no English translation,
"same 'amharic only' philosophy as the live generator." That claim was wrong on my part —
the live sentence generator actually does include a translation (the `meaning` field,
revealed via a "Show translation" button on `SentenceCard`, same for per-word meanings). The
user caught this directly ("the sentence generator does include translations idk why u
think it doesnt"). Once corrected, decided stories should include translations, and more
so than the sentence generator: these are longer real narratives with less common/literary
vocabulary (e.g. "ወረበላዎች" in the Abera folktale), so losing the thread mid-paragraph is a
real risk in a way that losing one 3-6 word sentence isn't.

Turned out to be easy to source properly rather than manually translating: African
Storybook publishes the same stories in multiple languages, and the GitHub markdown mirror
(`global-asp/asp-source`) has an `en/` folder with matching numeric IDs, so the English
edition of each of the 4 shipped stories was already sitting right next to the Amharic one.
Confirmed page-for-page 1:1 alignment for 3 of the 4. The 4th, "Young Abera," turned out to
be a real localization, not a line-for-line translation: the English original
(`young-palinyang`) uses entirely different character names (Palinyang', Sausau,
Lokeyokoni, Alinyang') and a different nonsense call-song than what the Amharic translation
actually reads (a "moo, come find me" cattle-calling song built around ቦራ/Bora), so pasting
the English original's text as the `meaning` field would have shown character names on
screen that contradicted the Amharic text right next to them. Wrote that story's `meaning`
fields as a direct translation of the Amharic text itself instead, keeping the English
original only as a structural/plot reference, not literal source text.

Changed `pages` in `src/data/stories.js` from an array of Amharic strings to
`{ amharic, meaning }` objects, and reworked `StoryCard` (`SentenceReader.jsx`) so each page
is now a tappable button: tap reveals the English meaning and plays audio (same reveal
pattern as `DialogueCard`'s lines), tap again to hide. Also added a `titleMeaning` per story,
shown as a small dim gloss next to the Amharic title. No changes needed to the audio
pipeline since the underlying Amharic text per page didn't change, only how it's wrapped in
the data structure.

### 2026-07-27 — Added real (non-AI) Amharic children's stories to the Dialogues tab
The user floated reworking the Dialogues tab the same way Sentences had been split:
a heritage-speaker section and a beginner section. Their idea for the heritage side was
short children's stories in Amharic, explicitly *not* AI-generated, pulled from real
existing sources instead, since generation quality had already been a whole saga this
session. Wasn't sure yet what the non-heritage side would be.

Researched where such stories could actually come from. The African Storybook Initiative
(africanstorybook.org) turned out to have exactly this: openly-licensed (mostly CC-BY)
short illustrated stories in African languages including Amharic. Its content is also
mirrored as plain Markdown on GitHub (`global-asp/asp-source`), which made it possible to
pull real story text programmatically instead of scraping a JS-heavy site. That repo has 17
Amharic stories, 15 of them plain CC-BY, ranging from single-sentence-per-page picture books
up to full folktales.

Also looked at Bloom Library, which has a much bigger Amharic catalog (~48+ books found via
its OPDS API at api.bloomlibrary.org) and, notably, explicit reading-level tags ("first
sentences" / "first paragraphs" / "longer paragraphs") baked into the metadata, real graded
readers. But its licensing is messier: most of that catalog is CC-BY-NC or CC-BY-NC-SA (fine
for a free app, just needs attribution), some is CC-BY-NC-**ND** (riskier since reformatting
into the app's own card UI could count as a derivative, which ND forbids), 2 titles were
flagged "ask" (not freely usable at all), and a large fraction of the catalog turned out to
be Bible/Gospel stories and parables, not generally appropriate for a general-audience
language app. Extracting actual page text from Bloom also means parsing epub or PDF
downloads (not plain text like African Storybook's markdown mirror), so it was set aside for
a future expansion rather than this first batch.

Landed on: reuse the existing curated `DIALOGUES` as the non-heritage side (unchanged,
matches its existing role), add a new gold "Stories" section for the heritage side, sourced
from African Storybook via the GitHub markdown mirror. No English translation on the story
text itself, matching the same design philosophy as the live sentence generator (heritage
speakers already understand spoken Amharic; this is unaided script practice). Shipped 4
stories (`src/data/stories.js`): a very simple animal-sounds picture book
(`story_look_at_animals`, CC-BY-NC), a cute short family scene about porridge
(`story_porridge`, CC-BY), a repetitive simple "chasing the cat" story (`story_come_back_my_cat`,
CC-BY), and a fuller folktale about an orphan boy and his lost cattle (`story_young_abera`,
CC-BY) — deliberately a range from easiest to richest. Built a new `StoryCard` component
(list of pages, per-page play-audio button, bookmark, and a visible attribution/credit line
per the license requirements) and `playStoryPageAudio` in `audio.js`. Reused the existing
`reading_progress` table for bookmarking/read-status (no schema change, `item_id` is just
text) and the existing `find-missing-audio.js`/`generate-missing-audio.js` pipeline for
audio (42 files generated and confirmed present in `public/audio/stories/`).

### 2026-07-27 — Generator vocabulary variety fix, UI polish, and Phrases Final Test regating
Same day as the rebuild entry directly below: after trying the freshly-rebuilt generator,
the user reported the same problem in a new form, the same handful of nouns (bank, doro
wat, hotel) kept showing up across generations even with duplicate-of-exact-sentence
checking in place. Root cause: `theme` was being picked from the app's own curriculum
categories (`CATEGORY_ORDER` in `amharicPhrases.js`), the same categories the 40 static
`SENTENCES` draw their canonical vocabulary from, so any theme just steered Gemini back to
that category's "textbook" answer. Fixed by decoupling theme selection entirely from the
curriculum: a new ~95-item pool of specific everyday micro-scenarios (`THEMES`/`pickTheme()`
in `server/lib/gemini.js`), each too narrow for a single canonical answer to exist, plus a
new `extractOverusedWords()` in the route that names specific words back to Gemini once
they've shown up twice in a session. User confirmed this actually fixed it (8 test
generations came back with 8 completely different topics/nouns).

Then two rounds of UI polish, both reactive to specific "looks sloppy" feedback rather than
a redesign: first, added `ReadSectionHeader` (gold "Generate your own" vs. green "Practice
sentences") so the two sentence sources read as clearly distinct, including a
bookmarked-only variant of the generate header ("Saved generated sentences") so it doesn't
show an inert generate button with no button underneath it. Then fixed actual spacing bugs
once the user clarified "sloppy" meant alignment specifically: the saved-generated list's
label had been sharing the same `gap: 1rem` flex container as the cards, producing a much
bigger gap after the label than between cards; replaced scattered inline
`marginBottom`s with each section wrapped in one flex column with a single consistent
`gap`. Separately, user asked about the Dialogues tab having no equivalent polish/feature;
recommended just matching the header treatment as the lower-risk option versus also
building AI-generated dialogues, user said to hold off on deciding for now (open item).

Unrelated to the generator: the user proposed (as an open question, not a bug report) that
Common Phrases' Final Test shouldn't require browsing all 86 phrases to unlock, since a
heritage speaker likely already knows these everyday phrases from speaking Amharic and
browsing every card first is just friction. Went through two iterations: first gated on
merely *reaching* Level 7 (`highestLevel >= LEVELS.length`), but talking through Read mode's
own separate gate surfaced a bad interaction, since Read mode requires `isLevel7Mastered`
(actual 85% mastery, not just reaching), someone could unlock and pass the Final Test right
after reaching Level 7, then find Read mode still locked because they hadn't mastered it
yet, a confusing "I already passed, why is this still locked" moment. Retightened to gate on
`isLevel7Mastered(progress)` directly (the same check Read mode uses), so passing the Final
Test always implies Read mode's other requirement is already satisfied. That surfaced one
more thing: `isReadModeUnlocked` was re-checking `isLevel7Mastered` live on every render,
while `phraseTestPassed` is a permanent flag, so Read mode could in theory silently re-lock
if a later practice session dropped a Level 7 character's net score back below the mastery
threshold, even after the user had legitimately earned Read mode access before. Simplified
`isReadModeUnlocked` to just `phraseTestPassed === true`, closing that regression risk, and
dropped the locked-screen checklist from two items to one to match. Removed the now-fully-dead
browse-seen tracking (`browseSeen`/`onPhraseSeen` in `CommonPhrases.jsx`,
`loadBrowseSeen`/`markBrowseSeen`/`BROWSE_SEEN_KEY` in `phraseProgress.js`) since the new
gate doesn't need it and nothing else read it.

### 2026-07-27 — Live sentence generator rebuilt from scratch after teardown
Same day as the teardown entry directly below: immediately after removing the feature
entirely, the user asked to rebuild it with the same four requirements restated plainly
("generate any amharic sentence with ai, with audio, bookmark feature, and for it to be
fast"). Rather than inventing new architecture, rebuilt using the exact patterns already
proven to work well *mechanically* in the torn-down version, since the prior quality
complaint was about specific sentence outputs, not the pipeline: `gemini-flash-lite-latest`
with `thinkingConfig.thinkingBudget: 128`, unconstrained vocabulary (heritage-speaker
audience, separate from the 40 vocab-constrained static `SENTENCES`), Cloud TTS for audio,
a `generated_sentences` table for saves, duplicate-avoidance against both the static
40 and a session-only `recentGeneratedTexts` client ref, and the punctuation-tidying regex
safety net. Recreated: `server/lib/gemini.js`, `server/lib/tts.js`,
`server/routes/generatedSentences.js` (mounted in `server/index.js`), the table in
`db/schema.sql` (applied to local Postgres only so far, **Neon still pending**), the five
`generate*`/`saveGeneratedSentence`/etc. exports in `src/utils/firebase.js`,
`playAudioFromBase64`/`speakAmharicText` in `src/utils/audio.js`, and the Generate
button/preview/saved-list UI in `src/components/SentenceReader.jsx`. `SentenceCard` gained
optional `onPlayAudio`/`onPlayWordAudio`/`bookmarkTitle` props so the same component could
serve an ephemeral AI preview (bookmark icon repurposed as "Save", using the base64 audio
from the generate response) and the saved-generated list (bookmark icon repurposed as
"Remove", audio re-fetched on demand since bytes are never persisted) without forking it.
Deliberately avoided the earlier bookmark-filter bug (saved-generated section rendered
unconditionally this time, not nested inside the `!bookmarkedOnly` block). Verified via
direct backend smoke tests bypassing HTTP auth (a real Firebase ID token needs a browser):
4 back-to-back generations, 694-964ms end-to-end each, no duplicates, correct punctuation;
DB save/list/delete round-trip against local Postgres confirmed working. `npm run build`
and `scripts/validate-reading-vocab.js` both clean. Not yet exercised in an actual browser
click-through — that, plus the user's fresh reaction to sentence quality this time, is the
open item.

### 2026-07-27 — Live sentence generator built, iterated on extensively, then torn down
Same session as the entry directly below, continued: after the unconstrained-vocabulary
pivot (removing all the vocab-matching machinery in favor of "generate any basic Amharic
sentence"), still hit real problems. Generation speed was inconsistent (traced to Gemini's
default "thinking" behavior, fixed with `thinkingConfig` then a model swap to
`gemini-flash-lite-latest`), the rate limiter was too tight for active testing (raised
20 → 100/hour), Ctrl+Z had been used all session instead of Ctrl+C to stop the local
server, which only suspends a process rather than killing it, explaining the repeated
stale-port issues (ten zombie `node --watch` processes had piled up, cleaned out).
Repeats were still common even after adding a duplicate-of-the-40-static-sentences
check, root cause: nothing tracked what the model had already generated earlier in
the *same session*, since each request was stateless; added a client-tracked
`recentGeneratedTexts` list sent with each request to close that gap.

After all of that, the user judged output quality still wasn't good enough and asked
to remove the entire feature and restart rather than keep iterating. Fully torn down:
deleted `server/lib/gemini.js`, `server/lib/tts.js`, `server/routes/generatedSentences.js`;
reverted the route mount in `server/index.js`, the `generate*` exports in
`src/utils/firebase.js`, the `playAudioFromBase64`/`speakAmharicText` additions in
`src/utils/audio.js`, and all Generate-related state/UI in `src/components/SentenceReader.jsx`
(back to just the static list + "Continue" button, no top section); removed the
`.read-generate-*`/`.spin` CSS, the `generated_sentences` table from `db/schema.sql`
(and dropped it from local Postgres; it had never been confirmed applied to Neon, so
production needed no cleanup), and uninstalled `express-rate-limit`. Deliberately left
untouched: the 40 curated `SENTENCES` (35→40 content-quality work from earlier this
session) and `scripts/validate-reading-vocab.js`/`src/utils/readingVocab.js`/`src/data/cognates.js`
(the separate Claude-drafts-content-plus-validator workflow), neither is part of "the
generate sentences feature" and both predate or are independent of it. If AI sentence
generation comes up again, treat it as a from-scratch design, not a resume, none of
this session's specific choices (unconstrained vocabulary, lite model, thinking budget,
session-level duplicate tracking) should be assumed to still be the right call.

### 2026-07-27 — Live in-app sentence generator (what "AI sentence creator" actually meant)
Turned out the previous session's read of "AI sentence creator" (a Claude-drafted-content
+ validator-script workflow) wasn't what the user meant — they wanted a real feature
*in the running app*: a button a user clicks that calls an LLM live and shows/plays a
fresh sentence immediately, no Claude conversation or git commit involved. Re-planned
from scratch given this was a materially bigger scope (new LLM API + key, new backend
route, new DB table, new UI) — two Explore agents confirmed no rate-limiting library,
no LLM SDK, and no precedent anywhere in the app for user-triggered content generation
or for the frontend playing non-static audio (existing `src/utils/audio.js` functions
are all hardcoded to `/audio/...` file paths).

Built: `POST /api/generated-sentences/generate` calls Gemini (`server/lib/gemini.js`,
picked over Anthropic per user's choice, raw `fetch` against the REST endpoint rather
than adding an SDK, matching the existing TTS script's no-dependency philosophy) with a
prompt built from the exact same allowed-vocabulary set `validate-reading-vocab.js`
already checks against — extracted that vocab-set/checker logic out of the script into
`src/utils/readingVocab.js` so both share it, no duplicated source of truth. If Gemini's
output uses a disallowed word, the route re-prompts (up to 3 attempts total) pointing out
exactly which words weren't allowed, rather than just failing immediately. On success it
calls the existing Cloud TTS pattern (factored into `server/lib/tts.js`) and returns
everything — text + word breakdown + base64 audio — in one response; audio is never
written to disk anywhere in this flow.

User's scope call: ephemeral by default (each click shows a temporary card, nothing
persisted), but an explicit "Save" persists it to a new `generated_sentences` table
(one new table, `db/schema.sql`) — reused `SentenceCard`'s existing bookmark
button/icon for this (filled = saved, click to toggle) rather than building new UI,
since the interaction is identical. Saved sentences' audio is re-synthesized on demand
when replayed (`POST /:id/audio`) instead of ever being stored, avoiding needing any
file/blob storage infra. Added `onPlayAudio`/`onPlayWordAudio` override props to
`SentenceCard` (default to the old path-based behavior when omitted, so every existing
usage is unaffected) so generated content's live base64 audio and the browser-voice
fallback for word-chip taps could reuse the same card component instead of building a
parallel one. Rate-limited `/generate` specifically (`express-rate-limit`, 20/hour/uid)
since it's the only endpoint that costs real money per call.

User provided a `GEMINI_API_KEY` later the same session, which uncovered one bug before
it could be tested: the hardcoded model name `gemini-2.5-flash` returned a 404 "no
longer available to new users" for this key/project, despite `models.list` still
listing it as available. Switched to the `gemini-flash-latest` alias instead (resolves
to `gemini-3.6-flash` currently) specifically to avoid pinning to a version that can be
silently deprecated like this again. After that fix, verified the entire pipeline live:
generate, JSON parse, vocab validation (0 disallowed words), TTS synthesis (real MP3
bytes back), the actual Express route over real HTTP.

Then it kept generating near-identical sentences ("I want coffee," "I want coffee and
water"), because the prompt sent the entire allowed vocabulary in the same order every
call, so the model kept landing on the same "safe" combination. Fixed by picking a
random theme (one of `amharicPhrases.js`'s `CATEGORY_ORDER`) each call and, after a
follow-up cost question, replacing the full ~166-word list with a themed subset
(~30-50 words: everything from that category's phrases plus a random sample of the
rest) instead of dumping the whole vocabulary every time. Cuts input tokens
substantially and incidentally reinforces the variety fix.

Debugging "it's not generating" turned into a long chain: a stray orphaned `node`
process was squatting on port 3001 (`EADDRINUSE`), so the freshly-restarted dev server
silently never bound and requests hung pending forever, not just the new endpoint, every
API call including pre-existing ones. Killed it (`lsof -nP -iTCP:3001 -sTCP:LISTEN`,
`kill -9`) and the server started cleanly. After that, the real error surfaced: Gemini's
free tier caps at 20 requests/day per model per project, easy to exhaust while testing
(each click can cost up to 3 Gemini calls if the vocab validator rejects an attempt).
User asked for a cost estimate; answered with a historical-pattern estimate (not
confirmed for this specific newer model) rather than guessing a hard number. User then
enabled billing, but Gemini API billing is prepay, not postpay: the error changed from
"free tier quota exceeded" to "prepayment credits are depleted," meaning billing alone
doesn't remove the cap, the project needs actual prepay credits added at
ai.studio/projects. Once credits were added, the pipeline worked end-to-end for real.

Since the whole point of the curated static sentences is that they're free and reliable
(see the entry below), and the live generator turned out to have real cost/quota
fragility, "Generate a sentence" now tries an unread static sentence first (random pick,
reuses normal `reading_progress` read/bookmark tracking, no "Save" needed) and only
calls Gemini once all of them are read. First version of this had a bug: it only marked
a surfaced sentence as read once the user tapped into its words, same as the normal
list, so repeatedly clicking "Generate"/"Generate another" without engaging with each
card never advanced past the static set at all ("it's only giving the [static ones], not
generating new after"). Fixed by marking the pick read immediately when the button
surfaces it, clicking the button at all counts as "seen it," unlike browsing the list
normally where only real interaction counts.

User then asked whether the static set's size (35) was even right, and to make sure it
covered the most words/variety/importance. Checked: only 54 of `amharicPhrases.js`'s 86
phrases were used anywhere in `SENTENCES`, the other 32 were only reachable via
`DIALOGUES`, a separate tab the "Generate" fallback doesn't read from. First pass added
18 new sentences (one or two phrases each) targeting exactly those 32 phrases, bringing
the static set to 53. User flagged that 53 felt like too many; asked whether the concern
was volume or how long before the AI feature kicks in, answer was volume. Consolidated
the 18 into 8 denser sentences (several phrase pairs per entry, e.g. combining a
name/how-are-you/where-from exchange into one card) plus the one that was already
standalone, landing at 44. User then wanted a rounder number, split the single densest
entry (6 phrase-pairs in one card, arguably too packed anyway) back into two, landing on
a clean 45. Deleted the orphaned audio from the intermediate 53-sentence ids and
regenerated for the final set. Also reordered the tab: the static list (with "Continue")
now comes first, "Generate a sentence" comes after, framed explicitly as what to do once
you've read through the pre-made set.

User then asked directly whether the *original* 35 sentences had actually been touched
during any of this, correctly suspecting the answer was no, they hadn't, only new ones
had been added around them. Went back and actually audited the original 35: the
"X እፈልጋለሁ" (I want X) template appeared 8 times (`want_taxi`, `ticket_want`,
`silk_want`, `sira_want`, `khat_new`, `no_money`, `hurry_taxi`, `wait_no_money`), and
"is X good/well/far?" appeared 6-7 times, same grammar, different noun swapped in, not
real variety. First instinct was to flag a couple of phrase choices (`khat`, `feqer`) as
lower-priority using their `travelEssential` flag; user pushed back that `travelEssential`
shouldn't be used as an importance signal for this at all (and specifically that khat
*is* travel-relevant despite the flag), so that got dropped as a criterion entirely.
Fixed the actual grammar-template redundancy instead: merged the clearest near-duplicate
pairs in place (`want_taxi`+`silk_want` → `taxi_phone_want`, `sira_want`+`no_money` →
`work_money_want`, `ticket_want`+`khat_new` → `ticket_khat_want`, `wifi_good`+`pizza_good`
→ `wifi_pizza_good`, `family_well`+`brother_well` → `family_brother_well`), landing at a
final 40 sentences, still full 86-phrase coverage, noticeably less repetitive. Cleaned up
the now-orphaned audio for every removed/renamed id and regenerated for the 5 merged
entries.

Last change: user asked whether the original 35 should be removed from what "Generate"
can surface, now that the full static list is separately browsable at the top of the
Sentences tab (the earlier reorder). Realized the static-first fallback (surface an
unread static sentence before ever calling Gemini) had become redundant with that list's
own "Continue" button, since a user could just scroll up to find the same unread
sentence the button would've shown them. Flipped the priority: `handleGenerate` now
calls the live Gemini endpoint first on every click, and only falls back to a random
unread static sentence if that call throws (quota, billing, network, anything). Same
static pool as before, same read-marking-on-surface behavior, just demoted from primary
path to error-fallback. Verified live end-to-end again (real Gemini call succeeded
through the actual route) since this touched the client-side call order, not the
backend itself.

With that flip, the button no longer depends on finishing the static list, so its
position moved too: back to the top of the Sentences tab (a "Sentences" heading now
separates it from the static list below), since burying an always-available, no-longer-
sequential feature under 40 sentences of scrolling didn't make sense once it stopped
being "the reward for finishing."

User then reported the bookmark/"Save" button on generated sentences didn't work. Root
cause turned out to be two stacked problems, neither in the new feature's own logic:
(1) the `generated_sentences` table had been added to `db/schema.sql` (the source of
truth) but never actually applied to any real database this session, every save/list
call was hitting a table that didn't exist; (2) worse, `server/.env`'s `DB_HOST` was
pointed at a stale/legacy AWS RDS instance (already flagged as such in STATE.md) that
is now timing out entirely, meaning the local server couldn't reach *any* database, not
just this one, every DB-backed feature (reading progress, phrase progress, all of it)
has been silently broken locally. The frontend's `.catch(() => {})` error-swallowing
pattern hid this: saves looked like they worked (optimistic local state update) but
never persisted anything. Fixed by switching `server/.env` to local Postgres
(`DB_HOST=localhost`, matching `.env.example`'s defaults) and running
`psql amharic_fidel -f db/schema.sql` to actually create the missing table locally.
Verified with a real INSERT/SELECT/DELETE against a real Postgres row (had to first
insert a throwaway `users` row to satisfy the `generated_sentences_uid_fkey` constraint
for the synthetic test uid, then cleaned it up). This is a good example of why "updated
the schema file" and "the schema is actually applied" are two different, easy-to-conflate
facts, worth remembering for the next new table.

Once saving actually persisted, a second bug surfaced: toggling "Show bookmarked only"
made saved generated sentences disappear instead of showing them, exactly backwards.
Cause: the entire "Generate" section, including the "Your saved generated sentences"
list, was wrapped in one `{!bookmarkedOnly && (...)}` block, so the bookmark filter hid
the very thing it should surface. Split it: the "Generate a new sentence" button/preview
stays gated on `!bookmarkedOnly` (doesn't make sense while filtering to bookmarks), but
the saved-generated list now renders unconditionally, since it *is* the user's bookmarked
generated content. Also fixed the static list's "No bookmarked sentences yet" empty
state so it only shows when there are truly zero bookmarked items across both the static
list and the saved-generated list, not just the static one.

Committed and pushed everything (server routes/lib, cognates.js, readingVocab.js,
the 40-sentence readingSentences.js, the reordered/rebugfixed SentenceReader.jsx,
db/schema.sql). Deployment checklist follow-through surfaced two more gaps, both
about things Render never previously needed at runtime: `GEMINI_API_KEY` obviously
had to be added there, but so does `GOOGLE_API_KEY` (Cloud TTS), since before this
feature the deployed server never called it live, audio was always pre-baked
locally and committed as static files. Forgetting either one on Render produces the
exact same visible symptom: the live call fails, the fallback kicks in, and every
generated sentence shows an immediate checkmark (since a static fallback pick is
marked read the moment it's surfaced) even though nothing is actually broken in
the generation logic itself.

User then flagged two real quality issues once things were working end-to-end.
(1) Generation felt slow. Root cause: `gemini-flash-latest` (currently resolving
to `gemini-3.6-flash`) does extended internal "thinking" by default, over 1000
hidden reasoning tokens and ~6 seconds even for a one-word test reply, wasted
effort for a short constrained-vocabulary sentence. `thinkingConfig: {
thinkingBudget: 0 }` is rejected outright as an invalid value by this model, but
a small nonzero budget (128 tested) cut it to about 1 second with no drop in
output quality or vocab compliance, confirmed with several live test calls
before touching the real code. (2) Live-generated sentences had no ending
punctuation at all, unlike every static sentence. The prompt never asked for
any. Added explicit instructions (። for statements, ?/! for
questions/exclamations, matching the static convention, no space before the
mark, never doubled), which mostly fixed it, plus a small deterministic
`tidyPunctuationSpacing()` regex in the route as a safety net for the cases
where the model still left a stray space before the mark.

User then caught a subtler bug from an actual generated example: `አማርኛን ትንሽ
እናገራለሁ`, word order wrong, `ትንሽ` (a little) needs to directly precede `አማርኛ`
(Amharic) per how `amarenna`'s taught form `ትንሽ አማርኛ እናገራለሁ` is structured.
Root cause: the vocab-list builder flattens every taught phrase into loose
individual words with no memory of which words were only ever taught as one
fixed multi-word unit, so the model saw ትንሽ/አማርኛ/እናገራለሁ as three
independently swappable words and recombined them into an ungrammatical
order. There are 19 such multi-word phrases in `amharicPhrases.js` (compound
nouns like ቡና ቤት, city names like ባህር ዳር, fixed idioms like ችግር የለም),
all equally at risk. Added `fixedPhrasesIn()` to `generatedSentences.js`:
for a given call's vocab subset, find which taught multi-word phrases are
fully covered by it, and tell the prompt those specific ones must stay
adjacent and in order if used at all. Verified across all 8 phrase
categories with real Gemini calls: every multi-word phrase that appeared
stayed correctly ordered afterward.

That word-order fix immediately caused a new, related problem: `ትንሽ አማርኛ
እናገራለሁ` started showing up constantly, and it's exactly the phrase the user
already learned verbatim in Phrases, so regenerating it wasn't actually new
practice. Cause: several of the 19 "fixed units" (amarenna, sint_new,
wedet_new, dehna_negn, im_from, minim_ayidelem, cheger_yelem,
egzabihir_yemisgen, qes_qes_hid) are themselves already complete taught
sentences, not noun fragments needing composition, so telling the model
"these exact groups are valid, keep them intact" just handed it a ready-made
full answer to echo back, especially under the "language" theme, which has
few alternatives to amarenna. Fixed by adding an explicit rule: the output
must never be identical to just one fixed group by itself, it has to combine
one with additional words or use different vocabulary entirely. Verified
0/8 verbatim echoes afterward on the "language" theme forced repeatedly
(previously the worst offender), each result either extended the phrase
with more content or avoided it in favor of different vocabulary.

User pointed out the same duplicate-content problem exists one level up:
nothing stopped a generated sentence from exactly matching one of the 40
curated `SENTENCES` entries, also not new practice, just the same content
twice. Fixed the same way as vocab validation, both a prompt instruction and
a deterministic check, not relying on the model alone: pass all 40 existing
sentence texts to the prompt as "don't repeat any of these," and after
generation, normalize (strip punctuation/whitespace) and compare against the
existing set; an exact match gets treated as invalid and retried, same code
path as a disallowed word. Verified 0/6 duplicates afterward, including one
near-miss (`ምግብ እና ጠጅ እወዳለሁ` vs the static `... እፈልጋለሁ`) that correctly
wasn't flagged since the verb actually differs.

User then said generation still felt slow "sometimes," inconsistent with the
earlier "cut it to ~1s" claim. Measured it properly this time (instrumented
real route calls with per-attempt timing) instead of trusting a small
earlier sample: TTS was consistently fast (155-198ms) and never the issue,
but the Gemini call itself varied from 1.2s to 6s on a single first attempt
with zero retries, same `thinkingBudget: 128` setting every time. The earlier
"~1s" number was real but not representative, this model's latency is just
inherently variable even with thinking turned down. Tested
`gemini-flash-lite-latest` head-to-head against the full `gemini-flash-latest`
on the actual production prompt: 10/10 valid outputs, consistently
600-750ms, versus the full model's 1.2-6s spread. Switched `MODEL` in
`server/lib/gemini.js` to the lite variant. Full end-to-end route calls
afterward landed at 600ms-1.6s total including TTS, a real, consistent
improvement rather than a lucky sample.

Rate limit came up too: user reported "Couldn't generate a sentence right
now" after generating a bunch. Turned out to be the `/generate` rate limiter
(20/hour/uid), a reasonable guard when the model was slower and pricier, too
tight now that a call costs well under a cent and takes under a second.
Raised to 100/hour. Separately, the user pointed out Ctrl+Z (not Ctrl+C) had
been used to stop the local server throughout this whole session, Ctrl+Z
only *suspends* a process (SIGTSTP), it doesn't terminate it, which is
exactly why port 3001 kept needing a manual `lsof`/`kill -9` over and over.
Found ten stopped zombie `node --watch index.js` processes accumulated back
to `3Jul26`, cleaned them up; the two processes still running (`--watch`
parent + its child) turned out to be one legitimate session, not a leak.

Then a genuine design reconsideration: the app's own framing is "learning
to read/write the Fidel script, not the spoken language," which points at a
heritage-speaker-leaning audience who already know spoken Amharic and just
need script practice, not vocabulary scaffolding. For that audience,
constraining live generation to only-taught words is unnecessary, and
removing it would eliminate basically every bug fought this session (word
order breaking when phrases flatten into loose words, the model echoing
taught phrases back verbatim, duplicate detection needed at all). Weighed
against: the Phrases curriculum (86 phrases, cultural notes, gendered forms,
travel framing) reads like it's built for people with zero prior Amharic
too, for whom unconstrained content would introduce vocabulary they can't
parse yet. Landed on a split: the 40 curated `SENTENCES` and the Phrases
curriculum stay exactly as they are, fully vocab-scoped, for the guided
beginner path; live "Generate" becomes fully unconstrained, for reading
practice specifically. Removed `buildAllowedVocab`, `findDisallowedWords`,
`themedVocabSubset`, `fixedPhrasesIn`, and the disallowed-word retry path
from `generatedSentences.js` and `gemini.js` entirely (`src/utils/readingVocab.js`
is untouched and still used by `scripts/validate-reading-vocab.js` for the
still-constrained static content). Kept the duplicate-of-existing-SENTENCES
check and the punctuation handling, both still relevant regardless of
vocabulary constraints. Verified live afterward: noticeably richer,
more natural output (words like ትችላለህ "can you", መጠጣት "to drink" that
were never in the taught phrase list at all), still fast (760ms-1.3s),
still properly punctuated, no duplicates of the 40 static sentences.

Despite that, user reported repeats were still common once generating "a bunch"
in a row, which made sense once traced through: the duplicate check only ever
compared against the 40 permanent `SENTENCES`, never against anything the
model had already generated earlier in the same clicking session, and each
`/generate` request is otherwise completely stateless, so nothing stopped
the model from giving the exact same sentence back a few clicks later. User
also asked, reasonably, why fixes were being layered on incrementally rather
than the vocab-constraint logic just being torn out; confirmed that removal
already happened in full the previous turn (`buildAllowedVocab`,
`findDisallowedWords`, `themedVocabSubset`, `fixedPhrasesIn` are gone), what
remains (punctuation formatting, duplicate avoidance, a theme hint) isn't
leftover constraint machinery, it's the minimum any version of this feature
needs. Fixed the actual repeat bug: `SentenceReader.jsx` now keeps a
`recentGeneratedTexts` ref (last 20 sentences shown via Generate this
session, not persisted anywhere) and sends it as `recentTexts` in the
request body; the server merges it with the 40 static texts for both the
prompt's "don't repeat these" instruction and the deterministic
`normalizeForComparison()` check. Also strengthened the prompt to explicitly
push variety ("do not default to the same handful of safe sentences") and
nudge toward simpler/common vocabulary per the user's preference. Verified
with 8 rapid calls in one simulated session: 7 valid, all genuinely
distinct topics and vocabulary, zero repeats (the 8th was a test-harness
shell-escaping artifact, not an API failure).

### 2026-07-26 — "AI sentence creator" became a vocab validator, not an LLM integration
User asked about using AI to generate Read-mode content faster, and separately
about adding real birr amounts and Ethiopic numbers to existing dialogue
lines (both done manually first — see below). When asked to actually build
"the AI sentence creator," research turned up: no LLM text-generation API key
or SDK exists in this repo (the existing `GOOGLE_API_KEY` is Cloud
Text-to-Speech only, a different Google product), and any such pipeline would
still need the same human/Claude review step before merging anyway. Decided
against standing up new API infrastructure; instead, Claude drafts Read-mode
content directly in conversation (as it already had been doing), gated by a
new `scripts/validate-reading-vocab.js` that mechanically checks every word
in `SENTENCES`/`DIALOGUES` against the real allowed vocabulary — Common
Phrases, a new centralized `src/data/cognates.js` (loanwords + proper nouns
that were previously scattered inline with nothing to check them against),
and `ethiopicNumbers.js`. User confirmed two scope calls: proper
nouns/obviously-English-adjacent loanwords don't need pre-approval (just get
added to `cognates.js` in the same pass they're introduced), and new content
going forward doesn't need per-sentence manual review from the user — Claude
+ the validator are the quality gate now.

Running the validator against all existing content (the audit promised in
the previous log entry) found exactly two more real gaps, both honorific-
register words used in `dial_formal_greeting` but never taught: ይናገራሉ
(polite "do you speak?") and እባክዎ (formal "please"). Rather than reword
those dialogue lines down to casual register, added `formalAmharic` fields
to the `englizgna_yinageralu` and `ibakih` phrases (both already had the
male/female split, formal was just missing — `ibakih`'s own note already
mentioned እባክዎ in passing, same leak pattern as ወዴት/የለኝም before it) and
generated their audio. Validator now reports zero flags against all 35
sentences/paragraphs + 15 dialogues.

Also added real birr amounts to four dialogue lines that previously said the
vague "it's birr" with no number (ሂሳቡ ብር ነው → e.g. ሂሳቡ ሁለት መቶ ሃምሳ ብር ነው,
250 birr), after first trying unrealistically low amounts (50/100/200/300)
that the user correctly called out as implausible for current Ethiopian
prices — settled on 250/850/600/750 birr across the coffee house, restaurant,
airport taxi, and market radio dialogues. Considered gating Read mode behind
Numbers-page mastery now that it uses number words, but decided against it
per the user — Read mode's unlock stays exactly `isReadModeUnlocked()`
(Level 7 mastery + phrase test), no numbers requirement.

### 2026-07-25 — Untaught words leaking into Read mode sentences
User caught two Read-mode sentences using words that were never actually
taught as Common Phrases: ወዴት ("which way") in `passport_where`,
`hospital_where`, `dial_airport`, and `dial_medical`, and የለኝም ("I don't
have") in `no_money`/`wait_no_money`. Both words only appeared as an
aside inside a *different* phrase's `note` field (`wedet_new`'s note
mentions ወዴት ነው as a related form of የት ነው; `genzeb`'s note mentions
ገንዘብ የለኝም as an example sentence) — that note text got lifted into
`readingSentences.js` as if it were taught vocabulary, violating the
file's own "all words come from Common Phrases ONLY" rule. Fixed by
swapping ወዴት → የት (the word `wedet_new` actually teaches) throughout,
and rewording the money sentences to `ገንዘብ እፈልጋለሁ` ("I need money",
built from the taught `genzeb` + `ifelgalehu`). Regenerated the 14
affected audio files (`find-missing-audio.js` / `generate-missing-audio.js`
after deleting the stale ones) since content changed but ids/paths didn't.
No systematic audit was done beyond the two the user flagged — see the
STATE.md known-issues note if this keeps recurring.

### 2026-07-20 — Bookmarks + synced read-status for Read mode
Added a bookmark feature (tap the bookmark icon on any sentence/dialogue
card, filter to "show bookmarked only") and upgraded the existing
"already read" tracking from local-only to cloud-synced, per explicit
user request after discussing the tradeoff (local-only ships instantly
with no backend changes; synced is more useful but needs a new table +
API route + Render redeploy — user chose synced for both). New
`reading_progress` table (uid, item_id, read, bookmarked) — one row per
user per sentence/dialogue, since both flags are just "this user's
relationship to one reading item." Client-side: new
`src/utils/readingProgress.js` replacing the old local-only
`READ_SEEN_KEY` logic that used to live in `progress.js`. Follows the
exact same sync pattern as reading/writing/phrase/number progress: an
`onAuthChange` effect with the stale-response guard, wired into Reset
Progress and the identity-switch cache clear. This is the fifth instance
of this exact sync pattern in the codebase now — if a sixth progress
type is ever needed, it's a well-worn template at this point (schema
table → GET/PUT route → client utils file → onAuthChange effect →
reset/identity-switch wiring).

### 2026-07-20 — Reset Progress silently failing to refresh
User reported the "already read" checkmark on Read mode's sentences (and
dialogues) sometimes surviving a Reset Progress. Root cause:
`deleteMainProgressFromCloud()` in `Settings.jsx`'s `handleReset()` wasn't
wrapped in a try/catch, so if that request failed for any reason (a
cold-starting Render backend, a transient network blip), it threw and
`window.location.reload()` on the next line never ran. Local storage was
already correctly cleared by that point, but since the page never
reloaded, every screen kept showing stale in-memory React state — not
just the read-seen checkmarks, potentially anything. Fix: wrapped the
cloud delete in try/catch so `reload()` always runs regardless of whether
it succeeds. Good general lesson for this codebase: an unhandled
await-that-throws silently skips everything after it in the same async
function, which is an easy way for a "did the UI actually refresh" bug to
hide behind a "the data looks fine in the database" check.

### 2026-07-20 — Guest/user location tracking + this continuity system
Added self-hosted IP → country/city lookup (`geoip-lite`) for the admin
dashboard, after discussing with the user whether this was normal practice
(it is — same as any analytics tool's "visitors by country" view) and
choosing a self-hosted lookup over a third-party API for privacy (no IP ever
leaves the server, and the raw IP itself is never persisted, only the
derived location). User applied the Neon migration themselves via the SQL
Editor (had to warn them not to also run Neon's default placeholder
`playing_with_neon` example query sitting in the same editor). Confirmed
`upsertUserDoc()` fires on every app load, not just first sign-up, so
existing users/guests backfill automatically next time they visit — no
migration script needed for that part.

Also created this `.claude/continuity/` folder at the user's request, plus a
root `CLAUDE.md` pointing future sessions here, so a fresh session can read
STATE.md and immediately know where things stand instead of re-deriving
everything from git history and code.

### 2026-07-17 to 2026-07-20 — Em-dash cleanup, several rounds
What looked like a quick "remove em dashes from two lines" request turned
into multiple rounds: first a data-file sweep (fidel.js, amharicPhrases.js),
then a full re-scan across every component + server route (found 8 more the
first pass missed — JSX literals and component-level strings, not just data
files), then a correction pass after the user pointed out some em-dash→colon
swaps had been done mechanically without checking the sentence still read
naturally (a colon only works for a definition/example relationship; three
instances actually needed a contrast "but" or two full sentences instead).
Lesson: when doing a mechanical find-and-replace on prose, actually re-read
each result, don't just confirm the character is gone.

Also clarified and preserved a **connector-style exception**: "X — Y" labels
(row titles, page titles like "Admin — 5 users") are intentionally kept, only
em dashes used as a *sentence break* get removed. Documented in the memory
file `feedback_no_em_dashes.md`.

### 2026-07-17 — Nav/scroll audit + flag color bug
User pointed out the Flashcard mode's Wrong/Got it buttons required
scrolling, and was frustrated at having to report this per-mode individually
rather than it being caught everywhere at once ("isn't it obvious you should
apply to all"). Did a full audit and found the same issue in Word Reading
Exercise, Lesson Mode's quiz/audio steps, and Mixed Review (which turned out
to be dead code, not reachable from any nav path — fixed anyway for
consistency). Also fixed the Full Fidel Chart requiring a tiny horizontal
scroll per row (cells had a fixed min-width that didn't leave room for all 7
columns on narrow phones; switched to `min-width: 0` so flex shrinks cells to
exactly fill the row).

Separately: the header/dashboard flag decoration was using **vertical**
green/yellow/red stripes (Mali's flag) instead of Ethiopia's **horizontal**
ones — a `flex-direction` bug in the CSS recreation. Fixed the orientation,
but the user then asked to just use the real 🇪🇹 emoji instead of a CSS
recreation at all, so that's what's live now.

### 2026-07-16 to 2026-07-17 — Full visual redesign
User said the app "looks so basic." Planned and executed a large redesign:
replaced ~150 emoji with `lucide-react` icons (catalog undercounted the true
number twice — budget extra time for stragglers when doing an emoji sweep),
bolder gradient buttons + elevated cards, and a responsive nav (5 items +
"More" sheet on phone, full 9-item bar restored on desktop after the user
pointed out desktop had room for the old format). Also switched the
Dashboard's "Typing" quick-start button to "Flashcards" since typing Amharic
on a phone keyboard is rough.

Also fixed a real auth bug found during this work: the header showed no
name/photo for some accounts because Firebase only backfills top-level
`displayName`/`photoURL` at account creation — an account that got created
via the `credential-already-in-use` fallback path can have those fields
stay null even though the linked Google account has a real name/photo now.
Fixed with a `providerData` fallback in `AuthButton.jsx`. (A separate
attempt to fix a *different* reported issue — signing in as the wrong
Google account — by forcing `prompt: 'select_account'` was reverted; it
wasn't actually the cause of the reported symptom and the user asked for it
back out.)

### Earlier (dates approximate, prior to this log's creation)
- **Migrated from ad-hoc localStorage-merge guests to real Firebase
  Anonymous Auth + account linking.** This was a structural fix, not a
  patch, for a serious bug: a brand-new account had received another user's
  entire private history, root-caused via direct production database
  queries to a race condition (an in-flight cloud fetch under one identity
  still got applied after the identity changed). The immediate race was
  fixed with an identity-check guard, then the whole guest/merge concept was
  replaced so the underlying bug class can't recur.
- Built the admin dashboard, feedback submission feature, and various
  quiz/lesson mode UX fixes (keyboard shortcuts, swipe gestures, streak-calc
  race condition, React rules-of-hooks crashes on Numbers/Writing quiz
  completion).
- Removed persistent Dashboard "nudge cards" after the user had to ask twice
  — first ask was misread as "don't add more," not "remove what's there."

## 2026-12-18 — Rename, Arabic palette, short-vowel plan + first vowel lesson
- Renamed the site Polyglyph → **Scripts by Sun**. The name now lives only in
  `src/config/site.js` (header, dashboard hero, and `<title>` via a small
  Vite plugin), so future renames are one line. Pushed alone to main
  (98ad0d0) with the Arabic work left uncommitted; that push also added the
  missing `FORMS_EXPLAINER` export to `fidel.js`, which dc2537b's LessonMode
  imported but never committed — production builds had been failing since.
- Arabic theme snapped to schemecolor's "Arabic Colors" palette (#007A3D,
  #CE1225, black, white); Quick Start buttons now read as the 4 flag colors.
  Tradeoff noted to user: #007A3D is close to Amharic's #1a7a40.
- Decisions: Arabic phrases MSA only, fully vowelled with a hide toggle, no
  case endings. Short vowels move from reference-only to taught + quizzed,
  in 3 steps (see STATE.md). Old plan file mutable-greeting-flame.md was
  found missing; STATE.md is now the reference.
- Built step 1: the fatḥa/ḍamma/kasra lesson after Level 1 (VowelLesson.jsx).

## 2026-12-18 (later) — Arabic phrases, level reorder, connected reading
- Phrases: CommonPhrases.jsx made script-generic via PHRASE_SET in scripts.js;
  49 Arabic phrases (MSA, vowelled, no case endings, Arabizi) in all 4 modes;
  ArabicFlashcards.jsx deleted. Phrase levels computed from letters.
- That exposed that 40/49 phrases unlocked only at Level 7. Researched the
  Alif Baa textbook order (alphabet order with و ي early, ة in unit 6);
  user chose a hybrid: Alif Baa sequence + ن ل م ه ة moved to Levels 1-2.
  Added ة and ى as real letters (they were left out because the data followed
  the traditional 28-letter list).
- Break it apart (connected reading) added to Arabic lessons and mixed into
  the Arabic quiz; letters found count toward mastery of their joined shape.
- Short vowels lesson now gates Level 2; romanization switched to Arabizi;
  many same-answer quiz bugs fixed (sameAnswer / pickDistinctSounds).

## 2026-12-22 — Arabic launched as beta on main
Committed everything on `arabic` (1e8f4c5), fast-forwarded main and pushed
(Vercel deploys main). Before pushing: marked Arabic itself Beta in the script
pickers; confirmed unfinished parts are labeled (dialects beta/soon, Arabic Read
coming soon, Final Test locked until all phrases); smoke-tested every main screen
in both scripts with no page errors. Since the last log entry: dialect tree with
per-country overrides, Levantine + Gulf content, word writing + join items,
Arabic Numbers, letter-order tweaks (hamza L3, ع غ L5, ك L4), phrase list
curated to 88 (Amharic also 88), all Arabic audio generated without case
endings, reload bug fix. Pending on the user's side: run db/schema.sql on Neon
and redeploy Render, back to back (see STATE.md).

## 2026-12-22 — Admin split by script + feature usage tracking
User wanted separate Amharic/Arabic admin views and much more detail on what
people use (write, phrases, read, numbers…). Progress tables can only say "has
ever practised X", so added an `activity` table counting page/tab opens per user,
script and day. Admin page rebuilt with script tabs, usage overview, a daily
active chart and a per-feature table. Bundled into the pending backend migration
so one schema run + one Render deploy covers both. Tested routes against the
local DB and screenshotted the page with real local data.

## 2026-12-22 — Lessons 2 and 3, لا ligature
User asked what else needs teaching. Found: ay/aw were untaught (و/ي cards said
only oo/ee, so بَيْت would be read "beet"); sukun, shadda, sun/moon letters, the
silent a of "al-" also untaught though all appear in phrases; and the لا ligature
(in 10 phrases incl. السلام) was never mentioned. Built two gated lessons and a
ligature box. Dagger alif left for when Arabic Read gets content.
