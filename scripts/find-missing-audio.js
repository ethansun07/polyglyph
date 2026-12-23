#!/usr/bin/env node
/**
 * Cross-checks src/data/*.js (source of truth) against public/audio/ and
 * reports every expected audio file that doesn't exist yet.
 *
 * Usage: node scripts/find-missing-audio.js
 *
 * Writes scripts/missing-audio.json, consumed by generate-missing-audio.js.
 */

import { existsSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const AUDIO = join(ROOT, 'public', 'audio');

const { PHRASES } = await import('../src/data/amharicPhrases.js');
const { SENTENCES, DIALOGUES } = await import('../src/data/readingSentences.js');
const { STORIES } = await import('../src/data/stories.js');
const { LEVEL_WORDS } = await import('../src/data/levelWords.js');
const { FIDEL_ROWS } = await import('../src/data/fidel.js');
const { ARABIC_ROWS, getAudioText, pausalForm, VOWEL_LESSONS, getVowelLessonSyllables, getLessonExamples } = await import('../src/data/arabic.js');
const { ARABIC_LEVEL_WORDS } = await import('../src/data/arabicLevelWords.js');
const { ARABIC_PHRASES } = await import('../src/data/arabicPhrases.js');

const missing = [];

const check = (relPath, text, meta) => {
  if (!existsSync(join(AUDIO, relPath))) {
    missing.push({ path: relPath, text, ...meta });
  }
};

// ── Phrases (+ gendered/formal variants) ───────────────────────────────────
// `amharic` is a display string ("male / female / formal") when femaleAmharic
// is set — the male-only audio text is the segment before the first " / ".
for (const p of PHRASES) {
  const maleText = p.femaleAmharic ? p.amharic.split(' / ')[0] : p.amharic;
  check(`phrases/${p.id}.mp3`, maleText, { kind: 'phrase', id: p.id });
  if (p.femaleAmharic) check(`phrases/${p.id}_f.mp3`, p.femaleAmharic, { kind: 'phrase', id: p.id, variant: 'f' });
  if (p.formalAmharic) check(`phrases/${p.id}_formal.mp3`, p.formalAmharic, { kind: 'phrase', id: p.id, variant: 'formal' });
  if (p.groupAmharic) check(`phrases/${p.id}_group.mp3`, p.groupAmharic, { kind: 'phrase', id: p.id, variant: 'group' });
}

// ── Sentences ────────────────────────────────────────────────────────────
for (const s of SENTENCES) {
  check(`sentences/${s.id}.mp3`, s.amharic, { kind: 'sentence', id: s.id });
  s.words.forEach((word, i) => {
    check(`sentence-words/${s.id}_w${i}.mp3`, word.amharic, { kind: 'sentence-word', id: s.id, index: i });
  });
}

// ── Dialogue lines ──────────────────────────────────────────────────────
for (const d of DIALOGUES) {
  d.lines.forEach((line, i) => {
    check(`dialogues/${d.id}_${i}.mp3`, line.amharic, { kind: 'dialogue', id: d.id, index: i });
  });
}

// ── Story pages ──────────────────────────────────────────────────────────
for (const s of STORIES) {
  s.pages.forEach((page, i) => {
    check(`stories/${s.id}_${i}.mp3`, page.amharic, { kind: 'story', id: s.id, index: i });
  });
}

// ── Level words ──────────────────────────────────────────────────────────
for (const level of Object.keys(LEVEL_WORDS)) {
  for (const w of LEVEL_WORDS[level]) {
    check(`words/${w.id}.mp3`, w.amharic, { kind: 'word', id: w.id, level });
  }
}

// ── Arabic level words (Read Practice starter batch) ───────────────────────
for (const level of Object.keys(ARABIC_LEVEL_WORDS)) {
  for (const w of ARABIC_LEVEL_WORDS[level]) {
    // pausalForm: recorded without a case ending, matching how it's written
    check(`words/${w.id}.mp3`, pausalForm(w.text), { kind: 'word', id: w.id, level, language: 'arabic' });
  }
}

// ── Arabic phrases (Flashcards starter batch) ──────────────────────────────
for (const p of ARABIC_PHRASES) {
  check(`phrases/${p.id}.mp3`, pausalForm(p.arabic), { kind: 'phrase', id: p.id, language: 'arabic' });
}

// ── Fidel characters ───────────────────────────────────────────────────────
// Flat in public/audio/ (not a subfolder) — matches playCharAudio's
// `/audio/{rowId}_{order}.mp3` convention. Every one of these already exists
// today; checked anyway as a safety net for any row added later.
for (const row of FIDEL_ROWS) {
  for (const form of row.forms) {
    check(`${row.id}_${form.order}.mp3`, form.char, { kind: 'char', id: `${row.id}_${form.order}` });
  }
}

// ── Arabic characters ────────────────────────────────────────────────────
// Every positional form of a row sounds identical, so all of a row's forms
// share the same audio text (getAudioText — see arabic.js for why a short
// vowel gets added to bare consonants).
for (const row of ARABIC_ROWS) {
  const text = getAudioText(row);
  for (const form of row.forms) {
    check(`${row.id}_${form.order}.mp3`, text, { kind: 'char', id: `${row.id}_${form.order}`, language: 'arabic' });
  }
}

// ── Arabic between-level lessons (vowels, sukun, shadda, "al-") ─────────
// Quiz items and teaching examples, played as /audio/{rowId}_{order}.mp3.
const lessonItems = [...VOWEL_LESSONS.flatMap(l => getVowelLessonSyllables(l)), ...getLessonExamples()];
for (const it of new Map(lessonItems.map(i => [i.id, i])).values()) {
  check(`${it.rowId}_${it.order}.mp3`, pausalForm(it.audioText), { kind: 'lesson', id: it.id, language: 'arabic' });
}

console.log(`Missing: ${missing.length}`);
for (const m of missing) console.log(`  ${m.path}  (${m.text})`);

writeFileSync(join(__dirname, 'missing-audio.json'), JSON.stringify(missing, null, 2));
console.log(`\nWrote scripts/missing-audio.json`);
