/**
 * Audio utility.
 *
 * Priority (playCharAudio/playWordAudio/playPhraseAudio, any script):
 *   1. /audio/{...}.mp3  (local recordings)
 *   2. Browser speechSynthesis with a voice matched to the content's own
 *      script (am-ET for Amharic, ar-SA for Arabic), if available
 *   3. Silent — never falls back to English TTS
 *
 * Every other play*Audio function below (numbers, sentences, dialogues,
 * stories) is still Amharic-only content and always uses the am-ET voice
 * specifically.
 */

import { pausalForm } from '../data/arabic.js';

let currentAudio = null;

// Bumped by every function below that starts a new playback attempt.
// Anything that fell through to the speech-synthesis fallback checks this
// before actually speaking — if a newer call has already taken over (e.g.
// React StrictMode's dev-only double-effect firing the same "play this
// character" call twice on mount), the local <audio>'s play() promise for
// the *older* call rejects with an AbortError because it got paused before
// it could start, not because the file is missing. Without this check that
// stale call would still fall through and speak a TTS voice on top of the
// newer call's real recording — which is exactly the "plays in both male
// and female voice" bug this fixes.
let playToken = 0;

function beginPlayback() {
  playToken += 1;
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  return playToken;
}

function isCurrentToken(token) {
  return token === playToken;
}

// Per-language voice cache: language -> (undefined = not yet resolved,
// null = checked+not found, Voice = found). A Map instead of one variable
// so resolving Arabic's voice doesn't clobber Amharic's already-cached one.
const _voiceCache = new Map();

// First tag tried is each language's most likely exact match; startsWith
// catches any other regional voice a browser/OS happens to have installed.
const LOCALE = {
  amharic: { exact: 'am-ET', prefix: 'am' },
  arabic:  { exact: 'ar-SA', prefix: 'ar' },
};

export function resolveVoiceForLanguage(language = 'amharic') {
  const { exact, prefix } = LOCALE[language] || LOCALE.amharic;
  return new Promise(resolve => {
    if (_voiceCache.has(language)) { resolve(_voiceCache.get(language)); return; }
    if (!('speechSynthesis' in window)) { _voiceCache.set(language, null); resolve(null); return; }

    const pick = () => {
      const voices = speechSynthesis.getVoices();
      return voices.find(v => v.lang === exact) ||
             voices.find(v => v.lang.startsWith(prefix)) ||
             null;
    };

    const voices = speechSynthesis.getVoices();
    if (voices.length > 0) { _voiceCache.set(language, pick()); resolve(_voiceCache.get(language)); return; }

    const timer = setTimeout(() => { _voiceCache.set(language, null); resolve(null); }, 2500);
    speechSynthesis.addEventListener('voiceschanged', () => {
      clearTimeout(timer);
      _voiceCache.set(language, pick());
      resolve(_voiceCache.get(language));
    }, { once: true });
  });
}

// Kept for the many Amharic-only content players below (phrases, sentences,
// words, ...) — a thin fixed-language wrapper over the generalized resolver.
export function resolveAmharicVoice() {
  return resolveVoiceForLanguage('amharic');
}

function speakWithVoice(text, voice) {
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.voice = voice;
  utt.lang = voice.lang;
  utt.rate = 0.85;
  window.speechSynthesis.speak(utt);
}

// Plays a single local file. Returns true if the caller should proceed to
// its speech-synthesis fallback (a genuine failure), false if playback
// either started fine or this call was superseded by a newer one (see the
// `playToken` comment above).
async function tryLocalFile(path, token) {
  const audio = new Audio(path);
  currentAudio = audio;
  try {
    await audio.play();
    return false;
  } catch {
    if (!isCurrentToken(token)) return false;
    currentAudio = null;
    return true;
  }
}

export async function playCharAudio(charObj, settings) {
  if (!settings?.audioEnabled) return;
  const token = beginPlayback();

  // 1. Local MP3
  const path = `/audio/${charObj.rowId}_${charObj.order}.mp3`;
  if (!(await tryLocalFile(path, token))) return;

  // 2. Web Speech API, voice matched to the character's own script — falls
  // back to Amharic if a char object predates the `language` field (none do
  // as of this change, but stay defensive).
  const voice = await resolveVoiceForLanguage(charObj.language || 'amharic');
  if (voice && isCurrentToken(token)) {
    // audioText (Arabic: base letter + short vowel, e.g. "بَ") is what the
    // recorded MP3 actually says — use it here too so the fallback voice
    // matches. Scripts without it (Amharic) keep using the romanization
    // string, unchanged from before this multi-script generalization.
    speakWithVoice(charObj.audioText || charObj.romanization, voice);
  }
  // 3. Silent — no English fallback
}

export async function playPhraseAudio(phrase, settings) {
  if (!settings?.audioEnabled) return;
  const token = beginPlayback();

  const malePath    = phrase.audioPath || `/audio/phrases/${phrase.id}.mp3`;
  const femalePath  = phrase.femaleAmharic ? `/audio/phrases/${phrase.id}_f.mp3` : null;
  const formalPath  = phrase.formalAmharic  ? `/audio/phrases/${phrase.id}_formal.mp3` : null;
  const groupPath   = phrase.groupAmharic   ? `/audio/phrases/${phrase.id}_group.mp3` : null;

  const playFile = (path) => new Promise((resolve, reject) => {
    const audio = new Audio(path);
    currentAudio = audio;
    audio.addEventListener('ended', () => { if (currentAudio === audio) currentAudio = null; resolve(); });
    audio.play().catch(reject);
  });

  try {
    await playFile(malePath);
    if (femalePath && isCurrentToken(token)) {
      await new Promise(r => setTimeout(r, 400));
      if (isCurrentToken(token)) await playFile(femalePath);
    }
    if (formalPath && isCurrentToken(token)) {
      await new Promise(r => setTimeout(r, 400));
      if (isCurrentToken(token)) await playFile(formalPath);
    }
    if (groupPath && isCurrentToken(token)) {
      await new Promise(r => setTimeout(r, 400));
      if (isCurrentToken(token)) await playFile(groupPath);
    }
    return;
  } catch {
    if (!isCurrentToken(token)) return;
    currentAudio = null;
  }

  // Gendered/formal/group variants above are Amharic-only fields — Arabic
  // phrase objects simply don't have them, so those branches already no-op.
  const voice = await resolveVoiceForLanguage(phrase.language || 'amharic');
  if (voice && isCurrentToken(token)) {
    speakWithVoice(phrase.amharic || pausalForm(phrase.arabic), voice);
  }
}

export async function playNumberAudio(value, amharicWord, settings) {
  if (!settings?.audioEnabled) return;
  const token = beginPlayback();

  // 1. Local MP3 (public/audio/numbers/{value}.mp3)
  const path = `/audio/numbers/${value}.mp3`;
  if (!(await tryLocalFile(path, token))) return;

  // 2. am-ET Web Speech API
  const voice = await resolveAmharicVoice();
  if (voice && amharicWord && isCurrentToken(token)) {
    speakWithVoice(amharicWord, voice);
  }
}

export async function playWordAudio(word, settings) {
  if (!settings?.audioEnabled) return;
  const token = beginPlayback();

  const path = `/audio/words/${word.id}.mp3`;
  if (!(await tryLocalFile(path, token))) return;

  // Reading-drill words exist for more than one script now (levelWords.js's
  // `amharic` field vs. arabicLevelWords.js's `text` field — see the
  // comment on WordReadingExercise.jsx's getWordText for why they're named
  // differently) — voice/text both fall back to Amharic's original shape
  // when `language` is absent, so existing calls are unaffected.
  const voice = await resolveVoiceForLanguage(word.language || 'amharic');
  if (voice && isCurrentToken(token)) {
    // Arabic: read as written, with no case ending added (see pausalForm)
    speakWithVoice(word.language === 'arabic' ? pausalForm(word.text) : (word.amharic || word.text), voice);
  }
}

export async function playSentenceAudio(sentence, settings) {
  if (!settings?.audioEnabled) return;
  const token = beginPlayback();

  const path = `/audio/sentences/${sentence.id}.mp3`;
  if (!(await tryLocalFile(path, token))) return;

  const voice = await resolveAmharicVoice();
  if (voice && isCurrentToken(token)) speakWithVoice(sentence.amharic, voice);
}

export async function playSentenceWordAudio(sentenceId, wordIndex, amharic, settings) {
  if (!settings?.audioEnabled) return;
  const token = beginPlayback();

  const path = `/audio/sentence-words/${sentenceId}_w${wordIndex}.mp3`;
  if (!(await tryLocalFile(path, token))) return;

  const voice = await resolveAmharicVoice();
  if (voice && isCurrentToken(token)) speakWithVoice(amharic, voice);
}

export async function playDialogueLineAudio(dialId, lineIndex, amharic, settings) {
  if (!settings?.audioEnabled) return;
  const token = beginPlayback();

  const path = `/audio/dialogues/${dialId}_${lineIndex}.mp3`;
  if (!(await tryLocalFile(path, token))) return;

  const voice = await resolveAmharicVoice();
  if (voice && isCurrentToken(token)) speakWithVoice(amharic, voice);
}

export async function playStoryPageAudio(storyId, pageIndex, amharic, settings) {
  if (!settings?.audioEnabled) return;
  const token = beginPlayback();

  const path = `/audio/stories/${storyId}_${pageIndex}.mp3`;
  if (!(await tryLocalFile(path, token))) return;

  const voice = await resolveAmharicVoice();
  if (voice && isCurrentToken(token)) speakWithVoice(amharic, voice);
}

export function stopAudio() {
  beginPlayback();
}

// Live-generated sentences have no static file path, only base64 MP3 bytes
// returned straight from the server (see server/lib/tts.js), so this skips
// the file-then-speechSynthesis fallback chain the other players use.
export async function playAudioFromBase64(base64, settings) {
  if (!settings?.audioEnabled || !base64) return;
  beginPlayback();

  const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
  const audio = new Audio(url);
  currentAudio = audio;
  const cleanup = () => { URL.revokeObjectURL(url); if (currentAudio === audio) currentAudio = null; };
  audio.addEventListener('ended', cleanup);
  audio.addEventListener('error', cleanup);
  try {
    await audio.play();
  } catch {
    cleanup();
  }
}

export async function speakAmharicText(text, settings) {
  if (!settings?.audioEnabled || !text) return;
  const token = beginPlayback();
  const voice = await resolveAmharicVoice();
  if (voice && isCurrentToken(token)) speakWithVoice(text, voice);
}
