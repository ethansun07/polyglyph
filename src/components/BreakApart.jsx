import { useState, useRef, useEffect } from 'react';
import { CheckCircle2, Volume2 } from 'lucide-react';
import { playWordAudio } from '../utils/audio.js';
import { shuffle } from '../utils/quiz.js';
import { useEnterKey } from '../utils/useEnterKey.js';

// "Break it apart" (Arabic): a joined, unvowelled word is shown and the
// learner taps its letters in reading order (right to left) from tiles showing
// each letter's standalone shape. Trains recognizing a letter's joined shape
// inside a word, the skill Amharic doesn't need (Fidel never joins).
// Used as the last lesson step (BreakApartStep) and mixed into the Arabic
// quiz (QuizMode, via BreakApartWord).
//
// The word is drawn one <span> per letter, each padded with a zero-width
// joiner (U+200D) on whichever sides it connects. That makes every span shape
// itself exactly as it would inside the word, so the word still looks joined,
// while letting us color the letters found so far and point at the next one.

const ZWJ = '\u200d';
const WORDS_PER_LESSON = 4;
const MAX_TILES = 6;

/** Words for a level: the explicit Break-apart list, or that level's
 *  word-drill words (their vowel marks are stripped by splitWord). */
export function getBreakApartWords(script, level) {
  const raw = script.BREAK_APART_WORDS?.[level] || script.LEVEL_WORDS?.[level] || [];
  return raw
    .map(w => ({ id: w.id, level, text: w.text, meaning: w.meaning, parts: script.splitWord?.(w.text) }))
    .filter(w => w.parts && w.parts.length >= 2);
}

/** Words for the listening version (Audio quiz mode): only the fully vowelled
 *  level word lists, never the unvowelled Break-apart list, since a voice needs
 *  the vowels to say a word right (and those words have recordings). */
export function getListenWords(script, level) {
  return (script.LEVEL_WORDS?.[level] || [])
    .map(w => ({ ...w, level, parts: script.splitWord?.(w.text) }))
    .filter(w => w.parts && w.parts.length >= 2);
}

function buildTiles(script, level, word) {
  const known = script.LEVELS.filter(l => l.level <= level)
    .flatMap(l => l.rowIds)
    .map(id => script.getRowById(id))
    .filter(r => r && !r.extended);
  const inWord = [...new Set(word.parts.map(p => p.rowId))];
  const others = shuffle(known.filter(r => !inWord.includes(r.id))).slice(0, Math.max(0, MAX_TILES - inWord.length));
  return shuffle([...inWord.map(id => script.getRowById(id)), ...others]);
}

/**
 * One word. Calls onLetter(part, firstTry) each time a letter is found
 * (firstTry = no wrong tap on that letter), then onDone(missedAny) once the
 * whole word is found. Remount with a new `key` for the next word.
 */
/**
 * listen: the Audio-mode version. The word is played instead of shown, and the
 * learner taps the letters they hear, in order (spelling from sound, the
 * listening counterpart of reading it apart). The written word appears only
 * once it's complete. `settings` carries audioEnabled for playback.
 */
export function BreakApartWord({ script, word, onLetter, onDone, listen = false, settings }) {
  const [tiles]               = useState(() => buildTiles(script, word.level, word));
  const [pos, setPos]         = useState(0);
  const [wrongTile, setWrong] = useState(null);
  const missedHere = useRef(false); // wrong tap on the current letter
  const missedAny  = useRef(false);

  const done = pos >= word.parts.length;
  const play = () => playWordAudio(word, settings ?? { audioEnabled: true });

  // Listening version: play the word as soon as the question appears
  useEffect(() => { if (listen) play(); }, []); // eslint-disable-line

  function tap(row) {
    if (done) return;
    const part = word.parts[pos];
    if (row.id === part.rowId) {
      onLetter?.(part, !missedHere.current);
      missedHere.current = false;
      setWrong(null);
      const next = pos + 1;
      setPos(next);
      if (next >= word.parts.length) onDone?.(missedAny.current);
    } else {
      missedHere.current = true;
      missedAny.current = true;
      setWrong(row.id);
      setTimeout(() => setWrong(w => (w === row.id ? null : w)), 600);
    }
  }

  return (
    <>
      <div className={`quiz-card ba-card ${done ? (missedAny.current ? 'quiz-wrong' : 'quiz-correct') : ''}`}>
        {listen ? (
          <>
            <p className="quiz-prompt">Listen, then tap the letters you hear, in order (right to left).</p>
            <button className="audio-step-play" onClick={play}><Volume2 size={16} strokeWidth={2.25} /> Play again</button>
            {done && <div className="ba-word" dir="rtl">{word.text}</div>}
          </>
        ) : (
          <>
            <p className="quiz-prompt">Tap its letters in order, starting on the right.</p>
            <div className="ba-word" dir="rtl">
              {word.parts.map((p, i) => (
                <span key={i} className={i < pos ? 'ba-found' : i === pos && !done ? 'ba-next' : ''}>
                  {(p.joinsPrev ? ZWJ : '') + p.letter + (p.joinsNext ? ZWJ : '')}
                </span>
              ))}
            </div>
          </>
        )}

        <div className="ba-slots" dir="rtl">
          {word.parts.map((p, i) => (
            <span key={i} className={`ba-slot ${i < pos ? 'ba-slot-filled' : ''} ${i === pos && !done ? 'ba-slot-next' : ''}`}>
              {i < pos ? p.letter : ''}
            </span>
          ))}
        </div>

        {done && (
          <div className="ba-meaning">
            <CheckCircle2 size={16} strokeWidth={2.25} /> {listen && word.correct ? <><b>{word.correct}</b> · </> : null}"{word.meaning}"
          </div>
        )}
      </div>

      {!done && (
        <div className="ba-tiles">
          {tiles.map(r => (
            <button key={r.id} className={`ba-tile ${wrongTile === r.id ? 'ba-tile-wrong' : ''}`} onClick={() => tap(r)}>
              {r.baseName}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/** Lesson step: 4 words from this level, then onComplete(score, total). */
export default function BreakApartStep({ script, level, onLetter, onComplete }) {
  const [words] = useState(() => shuffle(getBreakApartWords(script, level)).slice(0, WORDS_PER_LESSON));
  const [wIdx, setWIdx]   = useState(0);
  const [wordDone, setWordDone] = useState(false);
  const [score, setScore] = useState(0);

  const word = words[wIdx];

  function nextWord() {
    if (wIdx + 1 >= words.length) { onComplete(score, words.length); return; }
    setWIdx(i => i + 1);
    setWordDone(false);
  }

  useEnterKey(wordDone, nextWord);

  // LessonMode only includes this step when the level has words
  if (!word) return null;

  return (
    <div className="lesson-step">
      <div className="page-title-row">
        <h2 className="page-title">Break it apart</h2>
        <span className="lesson-step-round">Word {wIdx + 1} of {words.length}</span>
      </div>
      <p className="page-sub">Arabic letters join up inside words. Find each one.</p>

      <BreakApartWord
        key={word.id}
        script={script}
        word={word}
        onLetter={onLetter}
        onDone={missed => { if (!missed) setScore(s => s + 1); setWordDone(true); }}
      />

      {wordDone && (
        <div className="quiz-next-bar">
          <button className="btn btn-primary btn-next" onClick={nextWord}>
            {wIdx + 1 >= words.length ? 'Finish →' : 'Next word →'}
          </button>
        </div>
      )}
    </div>
  );
}
