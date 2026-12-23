import { useTrackActivity } from '../utils/activity.js';
import { useState, useEffect, useRef } from 'react';
import {
  X, Undo2, Trash2, Star, Volume2, Grid3x3, Check, XCircle, CheckCircle2,
  Lock, Copy, PenLine,
} from 'lucide-react';
import { getScript, DEFAULT_LANGUAGE } from '../data/scripts.js';
import { isLevelUnlocked } from '../utils/progress.js';
import {
  loadWritingProgress, saveWritingProgress,
  resetWritingProgress,
  recordWritingResult,
  isWritingMastered,
  getWritingState,
  weightedPickChar,
  getWritingStats,
  getWritingWeight as getWritingWeightFor,
} from '../utils/writingProgress.js';
import { auth, onAuthChange, loadWritingProgressFromCloud, saveWritingProgressFromCloud } from '../utils/firebase.js';
import DrawingCanvas from './DrawingCanvas.jsx';
import { playCharAudio, playWordAudio } from '../utils/audio.js';
import { shuffle } from '../utils/quiz.js';
import { buildWritingSession, WORD_SESSION_SIZE } from '../utils/writingSession.js';
import { useEnterKey } from '../utils/useEnterKey.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────
// selectedLevels: Set<number> — empty means "all unlocked"
function buildPool(recognitionProgress, selectedLevels, script, language) {
  const unlockedNums = script.LEVELS
    .filter(l => isLevelUnlocked(recognitionProgress, l.level, language))
    .map(l => l.level);

  const activeNums = selectedLevels.size === 0
    ? unlockedNums
    : [...selectedLevels].filter(l => unlockedNums.includes(l));

  return script.getAllChars().filter(c => {
    const lvl = script.LEVELS.find(l => l.rowIds.includes(c.rowId));
    return lvl && activeNums.includes(lvl.level);
  });
}

// ─── Toolbar shared by all modes ──────────────────────────────────────────────
function CanvasToolbar({ onClear, onUndo, hasStrokes, extra }) {
  return (
    <div className="canvas-toolbar">
      <button className="btn btn-secondary canvas-tool-btn" onClick={onUndo} disabled={!hasStrokes}>
        <Undo2 size={16} strokeWidth={2.25} /> Undo
      </button>
      <button className="btn btn-secondary canvas-tool-btn" onClick={onClear} disabled={!hasStrokes}>
        <Trash2 size={16} strokeWidth={2.25} /> Clear
      </button>
      {extra}
    </div>
  );
}

// ─── Copy Mode ────────────────────────────────────────────────────────────────
function CopyMode({ chars, writingProgress, settings, script, words = [] }) {
  const [selectedRows, setSelectedRows] = useState(() => new Set());
  const [idx, setIdx]                 = useState(0);
  const [strokes, setStrokes]         = useState([]);

  const rowIds = [...new Set(chars.map(c => c.rowId))];
  const rows   = rowIds.map(id => script.getRowById(id)).filter(Boolean);

  const activeChars = selectedRows.size === 0 ? chars : chars.filter(c => selectedRows.has(c.rowId));
  const char = activeChars[idx % activeChars.length];

  useEffect(() => { if (char) playCharAudio(char, settings); }, [idx, selectedRows]);

  function next() { setIdx(i => (i + 1) % activeChars.length); setStrokes([]); }
  function prev() { setIdx(i => (i - 1 + activeChars.length) % activeChars.length); setStrokes([]); }

  useEnterKey(activeChars.length > 1, next);

  function toggleRow(rowId) {
    setSelectedRows(prev => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId); else next.add(rowId);
      return next;
    });
    setIdx(0);
    setStrokes([]);
  }

  const mastered = char && isWritingMastered(writingProgress, char.id);

  return (
    <div className="writing-mode-content">
      <p className="writing-instructions">
        Study the character above, then copy it onto the blank canvas.
        When you feel ready, switch to Quiz mode to write {script.splitWord ? 'whole words' : 'it'} from memory.
        {script.dir === 'rtl' && ' Arabic is written right to left.'}
      </p>

      <div className="level-selector" style={{flexWrap:'wrap'}}>
        <button
          className={`level-pill ${selectedRows.size === 0 ? 'active' : ''}`}
          onClick={() => { setSelectedRows(new Set()); setIdx(0); setStrokes([]); }}
        >All</button>
        {rows.map(row => (
          <button
            key={row.id}
            className={`level-pill ${selectedRows.has(row.id) ? 'active' : ''}`}
            onClick={() => toggleRow(row.id)}
          >
            {row.baseName}
          </button>
        ))}
      </div>

      <div className="writing-char-info">
        <span className="wci-char" dir={script.dir}>{char?.char}</span>
        <span className="wci-rom">{char?.romanization}</span>
        {mastered && <span className="wci-badge wci-mastered"><Star size={12} strokeWidth={2.25} /> Mastered</span>}
      </div>

      {char?.note && <div className="row-note" style={{marginBottom:'0.75rem'}}>{char.note}</div>}

      {/* Arabic: real words where this exact shape appears (e.g. initial ﺑ in بَيْت) */}
      {(() => {
        if (!char || !script.splitWord) return null;
        const usedIn = words.filter(w => script.splitWord(w.text)?.some(p => p.charId === char.id)).slice(0, 3);
        if (usedIn.length === 0) return null;
        return (
          <div className="letter-used-in">
            Used in: {usedIn.map((w, i) => (
              <span key={w.id}>{i > 0 && ', '}<bdi dir="rtl" className="letter-used-in-word">{w.text}</bdi> ({w.correct})</span>
            ))}
          </div>
        );
      })()}

      <DrawingCanvas
        guideChar={null}
        strokes={strokes}
        onStrokesChange={setStrokes}
        rtl={script.dir === 'rtl'}
      />

      <CanvasToolbar
        onClear={() => setStrokes([])}
        onUndo={() => setStrokes(s => s.slice(0, -1))}
        hasStrokes={strokes.length > 0}
        extra={
          <button
            className="btn btn-secondary canvas-tool-btn"
            onClick={() => char && playCharAudio(char, settings)}
          >
            <Volume2 size={16} strokeWidth={2.25} />
          </button>
        }
      />

      <div className="writing-nav">
        <button className="btn btn-secondary" onClick={prev} disabled={activeChars.length <= 1}>← Prev</button>
        <span className="writing-nav-count">{(idx % activeChars.length) + 1} / {activeChars.length}</span>
        <button className="btn btn-primary" onClick={next} disabled={activeChars.length <= 1}>Next →</button>
      </div>
    </div>
  );
}

// ─── Writing Session Summary ──────────────────────────────────────────────────
const WRITING_SESSION_SIZE = 10;

// scoreLog (optional): what the score counts. Arabic passes its questions
// (words + single shapes) there, while sessionLog holds every letter shape
// that got credit, which is what the mastery sections show. Amharic passes
// only sessionLog, where the two are the same.
function WritingSessionSummary({ sessionLog, scoreLog = sessionLog, preProgress, currentProgress, onKeepGoing }) {
  const correct = scoreLog.filter(e => e.result === 'correct').length;
  const almost  = scoreLog.filter(e => e.result === 'almost').length;
  const wrong   = scoreLog.filter(e => e.result === 'wrong').length;
  const total   = scoreLog.length;
  const pct     = total > 0 ? Math.round((correct / total) * 100) : 0;
  const scoreClass = pct >= 80 ? 'score-great' : pct >= 60 ? 'score-ok' : 'score-low';

  const seenMap = new Map();
  for (const e of sessionLog) {
    if (!seenMap.has(e.charId)) seenMap.set(e.charId, e);
  }
  const seen = [...seenMap.values()];

  const newlyMastered = seen.filter(({ charId }) =>
    !isWritingMastered(preProgress, charId) && isWritingMastered(currentProgress, charId)
  );
  const inProgress = seen.filter(({ charId }) => !isWritingMastered(currentProgress, charId));

  return (
    <div className="page session-summary">
      <h2 className="session-summary-title">Session Complete!</h2>

      <div className={`summary-score-display ${scoreClass}`}>
        <div className="summary-pct">{pct}%</div>
        <div className="summary-fraction">{correct} / {total} correct</div>
        {almost > 0 && <div style={{fontSize:'0.8rem', color:'var(--text-sec)'}}>{almost} almost · {wrong} wrong</div>}
      </div>

      {newlyMastered.length > 0 && (
        <div className="summary-section">
          <h3 className="summary-section-title"><Star size={17} strokeWidth={2.25} /> Newly Mastered</h3>
          <div className="summary-char-grid">
            {newlyMastered.map(({ charId, char, romanization }) => (
              <div key={charId} className="summary-char-badge badge-mastered">
                <span className="badge-fidel">{char}</span>
                <span className="badge-rom">{romanization}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {inProgress.length > 0 && (
        <div className="summary-section">
          <h3 className="summary-section-title">Progress toward mastery</h3>
          <p className="summary-section-sub">Need net +3 correct to master</p>
          <div className="summary-char-grid">
            {inProgress.map(({ charId, char, romanization }) => {
              const ws = getWritingState(currentProgress, charId);
              const net = Math.max(0, ws.correct - ws.wrong);
              const filled = Math.min(net, 3);
              const badgeCls = filled >= 2 ? 'badge-almost' : filled >= 1 ? 'badge-midway' : 'badge-new';
              return (
                <div key={charId} className={`summary-char-badge ${badgeCls}`}>
                  <span className="badge-fidel">{char}</span>
                  <span className="badge-rom">{romanization}</span>
                  <div className="badge-dots">
                    {[1, 2, 3].map(i => (
                      <span key={i} className={`badge-dot${i <= filled ? ' dot-filled' : ''}`} />
                    ))}
                  </div>
                  <span className="badge-count">{net}/3</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="summary-actions">
        <button className="btn btn-primary" onClick={onKeepGoing}>Keep Going →</button>
      </div>
    </div>
  );
}

// ─── Writing Quiz Mode ────────────────────────────────────────────────────────
// Chars whose romanization collides with another char's (ሀ/ኸ both "hä"; every
// Arabic letter's 4 positional forms all share one romanization by design)
// can't be fairly quizzed by a bare romanization prompt — which of the tied
// characters is "the" answer? Dedupe down to one representative per distinct
// sound instead of dropping the whole group, preferring the lowest `order`
// (1st/Isolated form) as the canonical one to write.
function unambiguousChars(chars) {
  const byRom = new Map();
  for (const c of chars) {
    const existing = byRom.get(c.romanization);
    if (!existing || c.order < existing.order) byRom.set(c.romanization, c);
  }
  return [...byRom.values()];
}

function WritingQuizMode({ chars, writingProgress, onResultSaved, recognitionProgress, settings, script, language }) {
  const quizChars = unambiguousChars(chars);
  const [strokes, setStrokes]     = useState([]);
  const [revealed, setRevealed]   = useState(false);
  const [seenInSession, setSeenInSession] = useState(() => new Set());
  const seenInSessionRef = useRef(seenInSession);
  seenInSessionRef.current = seenInSession;
  const [char, setChar]           = useState(() => weightedPickChar(quizChars, writingProgress));
  const [sessionLog, setSessionLog] = useState([]);
  const [preProgress, setPreProgress] = useState(writingProgress);
  const [showSummary, setShowSummary] = useState(false);
  const [showChart, setShowChart]   = useState(false);

  useEffect(() => { if (char) playCharAudio(char, settings); }, [char]);

  function nextChar(newWritingProg, excludeId = null) {
    const seen = seenInSessionRef.current;
    const unseen = quizChars.filter(c => !seen.has(c.id));
    const pickPool = unseen.length >= 1 ? unseen : quizChars;
    setChar(weightedPickChar(pickPool, newWritingProg || writingProgress, excludeId));
    setStrokes([]);
    setRevealed(false);
  }

  function grade(result) {
    const updated = recordWritingResult(writingProgress, char.id, result);
    saveWritingProgress(updated);
    saveWritingProgressFromCloud(updated).catch(() => {});
    onResultSaved(updated);
    const newLog = [...sessionLog, { charId: char.id, char: char.char, romanization: char.romanization, result }];
    setSeenInSession(s => { const n = new Set(s); n.add(char.id); return n; });
    setSessionLog(newLog);
    if (newLog.length >= WRITING_SESSION_SIZE) {
      setShowSummary(true);
    } else {
      nextChar(updated, char.id);
    }
  }

  // Must run on every render, before the early returns below — conditionally
  // skipping a hook call breaks React's rules of hooks and crashes to a
  // blank screen once showSummary flips to true or char becomes null.
  useEnterKey(!!char && !revealed && !showChart && !showSummary, () => setRevealed(true));

  if (showSummary) {
    return (
      <WritingSessionSummary
        sessionLog={sessionLog}
        preProgress={preProgress}
        currentProgress={writingProgress}
        onKeepGoing={() => {
          setPreProgress(writingProgress);
          setSessionLog([]);
          setShowSummary(false);
          setSeenInSession(new Set());
          nextChar(null, char?.id);
        }}
      />
    );
  }

  if (!char) {
    return <div className="empty-state">No characters available in this pool.</div>;
  }

  const ws  = getWritingState(writingProgress, char.id);
  const qNum = sessionLog.length + 1;

  return (
    <div className="writing-mode-content writing-quiz-page">
      {showChart && <WritingChartModal writingProgress={writingProgress} recognitionProgress={recognitionProgress} settings={settings} onClose={() => setShowChart(false)} script={script} language={language} />}

      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', width:'100%'}}>
        <div className="session-progress-pill">{qNum}/{WRITING_SESSION_SIZE}</div>
        {revealed && <button className="chart-peek-btn" onClick={() => setShowChart(true)}><Grid3x3 size={15} strokeWidth={2.25} /> Chart</button>}
      </div>

      {/* Prompt */}
      <div className={`quiz-card ${revealed ? 'quiz-card-revealed' : ''}`}>
        <div className="wq-prompt-rom">{char.romanization}</div>
        <button
          className="quiz-audio-btn"
          onClick={() => playCharAudio(char, settings)}
        ><Volume2 size={20} strokeWidth={2.25} /></button>

        {revealed && (
          <div className="wq-answer-reveal">
            <span className="wq-answer-label">Answer:</span>
            <span className="wq-answer-char" dir={script.dir}>{char.char}</span>
          </div>
        )}
      </div>

      <DrawingCanvas
        guideChar={null}
        strokes={strokes}
        onStrokesChange={setStrokes}
      />

      <CanvasToolbar
        onClear={() => setStrokes([])}
        onUndo={() => setStrokes(s => s.slice(0, -1))}
        hasStrokes={strokes.length > 0}
      />

      {char.note && revealed && <div className="feedback-note" style={{color:'var(--text-sec)'}}>{char.note}</div>}

      {!revealed ? (
        <div className="quiz-next-bar">
          <button className="btn btn-primary btn-next" onClick={() => setRevealed(true)}>
            Reveal Answer
          </button>
        </div>
      ) : (
        <div className="quiz-next-bar">
          <p className="wq-grade-label">How did you do?</p>
          <div className="wq-grade-btns">
            <button className="btn wq-btn-wrong"   onClick={() => grade('wrong')}><X size={16} strokeWidth={2.25} /> Wrong</button>
            <button className="btn wq-btn-almost"  onClick={() => grade('almost')}>≈ Almost</button>
            <button className="btn wq-btn-correct" onClick={() => grade('correct')}><Check size={16} strokeWidth={2.25} /> Correct</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Word Writing (Arabic) ────────────────────────────────────────────────────
// Real Arabic writing is joining letters, which single-letter practice never
// trains. Here the learner writes a whole word from its sounds (romanization,
// audio) and meaning on a wide canvas, then reveals it and grades themselves,
// like the letter quiz (no handwriting recognition). "Show the letters" lays
// the word out as separate letters, so they practice joining them.
//
// Words and letters feed each other (decided 2026-12-18):
// - A word graded Correct also credits every letter shape in it (بَيْت →
//   ba_2, ya_3, ta_4) in writing progress. After Almost/Wrong, the learner can
//   tap which letters were off: those count as misses, the rest as right
//   (or skip, and the letters get nothing).
// - Sessions favor words containing the learner's weakest letter shapes.
// Word results are stored under the word's id (aw_...), next to the letters.

// Session building (words + uncovered single shapes) lives in
// src/utils/writingSession.js so its distribution can be tested on its own.

function WordWritingMode({ words, chars = [], writingProgress, onResultSaved, settings, script }) {
  const [queue] = useState(() => buildWritingSession(words, chars, writingProgress, script, !!settings?.extendedChars));
  const [idx, setIdx]           = useState(0);
  const [strokes, setStrokes]   = useState([]);
  const [phase, setPhase]       = useState('write'); // write → revealed → (pickOff) → next word
  const [showPieces, setShowPieces] = useState(false);
  const [offParts, setOffParts] = useState(() => new Set());
  const [pendingResult, setPendingResult] = useState(null);
  const [results, setResults]   = useState([]);
  // Every letter shape that got a result this session (from shapes inside
  // words and inside join items), for the mastery summary
  const [shapeLog, setShapeLog] = useState([]);
  const [startProgress] = useState(writingProgress);
  const progressRef = useRef(writingProgress);
  progressRef.current = writingProgress;
  const logShapes = entries => setShapeLog(l => [...l, ...entries]);

  const item = queue[idx];
  const done = idx >= queue.length;
  const word = item?.kind === 'word' ? item.word : null;
  const join = item?.kind === 'join' ? item : null;   // generated "join these letters"
  const parts = word ? (script.splitWord?.(word.text) || []) : join ? join.parts : [];

  useEffect(() => { if (word) playWordAudio(word, settings); }, [idx]); // eslint-disable-line

  function save(updated) {
    saveWritingProgress(updated);
    saveWritingProgressFromCloud(updated).catch(() => {});
    onResultSaved(updated);
    progressRef.current = updated;
  }

  function nextWord(result) {
    setResults(r => [...r, { item, result }]);
    setIdx(i => i + 1);
    setStrokes([]);
    setPhase('write');
    setShowPieces(false);
    setOffParts(new Set());
    setPendingResult(null);
  }

  function grade(result) {
    // A real word has its own progress entry; a generated join only credits its letters
    let updated = word ? recordWritingResult(progressRef.current, word.id, result) : progressRef.current;
    if (result === 'correct') {
      // Whole word right: every shape in it was written right
      for (const p of parts) updated = recordWritingResult(updated, p.charId, 'correct');
      logShapes(parts.map(p => ({ charId: p.charId, char: p.formChar, romanization: p.romanization, result: 'correct' })));
      save(updated);
      nextWord(result);
    } else {
      save(updated);
      setPendingResult(result);
      setPhase('pickOff');
    }
  }

  function finishPickOff(skip) {
    if (!skip) {
      let updated = progressRef.current;
      parts.forEach((p, i) => { updated = recordWritingResult(updated, p.charId, offParts.has(i) ? 'wrong' : 'correct'); });
      logShapes(parts.map((p, i) => ({ charId: p.charId, char: p.formChar, romanization: p.romanization, result: offParts.has(i) ? 'wrong' : 'correct' })));
      save(updated);
    }
    nextWord(pendingResult);
  }

  function toggleOff(i) {
    setOffParts(prev => { const n = new Set(prev); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  }

  useEnterKey(!!item && phase === 'write', () => setPhase('revealed'));

  if (queue.length === 0) {
    return <div className="empty-state">Nothing to practise for these levels yet.</div>;
  }

  if (done) {
    return (
      <WritingSessionSummary
        sessionLog={shapeLog}
        scoreLog={results}
        preProgress={startProgress}
        currentProgress={progressRef.current}
        onKeepGoing={() => onResultSaved(progressRef.current, true)}
      />
    );
  }

  return (
    <div className="writing-mode-content writing-quiz-page">
      <div className="session-progress-pill">{idx + 1}/{queue.length}</div>

      {join && (
        <div className={`quiz-card ${phase !== 'write' ? 'quiz-card-revealed' : ''}`}>
          <p className="quiz-prompt">Join these letters, right to left:</p>
          <div className="ww-pieces ww-pieces-big" dir="rtl">{join.parts.map((p, i) => <span key={i}>{p.letter}</span>)}</div>
          {phase !== 'write' && (
            <>
              <div className="ww-answer" dir="rtl">{join.text}</div>
              <div className="ww-answer-note">Practice letters, not a real word.</div>
            </>
          )}
        </div>
      )}
      {word && (
      <div className={`quiz-card ${phase !== 'write' ? 'quiz-card-revealed' : ''}`}>
        <p className="quiz-prompt">Write this word right to left, letters joined:</p>
        {/* The sounds are the main clue for spelling (baab → ب ا ب); the meaning is secondary */}
        <div className="ww-prompt-rom">{word.correct}</div>
        <div className="ww-prompt-meaning">"{word.meaning}"</div>
        <button className="quiz-audio-btn" onClick={() => playWordAudio(word, settings)}><Volume2 size={20} strokeWidth={2.25} /></button>

        {phase === 'write' && !showPieces && parts.length > 1 && (
          <button className="ww-hint-btn" onClick={() => setShowPieces(true)}>Show the letters</button>
        )}
        {phase === 'write' && showPieces && (
          <div className="ww-pieces" dir="rtl">{parts.map((p, i) => <span key={i}>{p.letter}</span>)}</div>
        )}

        {phase !== 'write' && (
          <>
            <div className="ww-answer" dir="rtl">{word.text}</div>
            <div className="ww-answer-note">You don't need to write the short vowels.</div>
          </>
        )}
      </div>
      )}

      <DrawingCanvas key={idx} wide rtl guideChar={null} strokes={strokes} onStrokesChange={setStrokes} />
      <CanvasToolbar onClear={() => setStrokes([])} onUndo={() => setStrokes(s => s.slice(0, -1))} hasStrokes={strokes.length > 0} />

      {phase === 'write' && (
        <div className="quiz-next-bar">
          <button className="btn btn-primary btn-next" onClick={() => setPhase('revealed')}>Reveal Answer</button>
        </div>
      )}
      {phase === 'revealed' && (
        <div className="quiz-next-bar">
          <p className="wq-grade-label">How did you do?</p>
          <div className="wq-grade-btns">
            <button className="btn wq-btn-wrong"   onClick={() => grade('wrong')}><X size={16} strokeWidth={2.25} /> Wrong</button>
            <button className="btn wq-btn-almost"  onClick={() => grade('almost')}>≈ Almost</button>
            <button className="btn wq-btn-correct" onClick={() => grade('correct')}><Check size={16} strokeWidth={2.25} /> Correct</button>
          </div>
        </div>
      )}
      {phase === 'pickOff' && (
        <div className="quiz-next-bar ww-pickoff">
          <p className="wq-grade-label">Which letters were off? Tap them.</p>
          <div className="ww-pickoff-parts" dir="rtl">
            {parts.map((p, i) => (
              <button key={i} className={`ww-pickoff-part ${offParts.has(i) ? 'ww-off' : ''}`} onClick={() => toggleOff(i)}>
                {p.formChar}
              </button>
            ))}
          </div>
          <div className="wq-grade-btns">
            <button className="btn btn-secondary" onClick={() => finishPickOff(true)}>Skip</button>
            <button className="btn btn-primary" onClick={() => finishPickOff(false)}>Done</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Writing Progress Grid ────────────────────────────────────────────────────
function WritingProgressGrid({ writingProgress, recognitionProgress, settings, script, language }) {
  const unlockedNums = script.LEVELS
    .filter(l => isLevelUnlocked(recognitionProgress, l.level, language))
    .map(l => l.level);

  return (
    <div className="writing-mode-content">
      {/* Legend */}
      <div className="wp-grid-legend">
        <span className="wp-legend-item"><span className="wp-legend-dot wp-dot-unseen" />Unseen</span>
        <span className="wp-legend-item"><span className="wp-legend-dot wp-dot-attempted" />In progress</span>
        <span className="wp-legend-item"><span className="wp-legend-dot wp-dot-mastered" />Mastered</span>
      </div>

      {script.LEVELS.map(lvl => {
        const unlocked = unlockedNums.includes(lvl.level);
        const lvlRows = script.ROWS.filter(r => lvl.rowIds.includes(r.id));
        return (
          <div key={lvl.level} className={`chart-level ${unlocked ? '' : 'chart-level-locked'}`}>
            <div className="chart-level-header">
              <span className="chart-level-badge">
                {unlocked ? `Level ${lvl.level}` : <><Lock size={13} strokeWidth={2.25} /> Level {lvl.level}</>}
              </span>
            </div>
            <div className="chart-rows">
              {lvlRows.map(row => (
                <div key={row.id} className="chart-row">
                  <div className="chart-row-label">
                    <span className="chart-row-base" dir={script.dir}>{row.baseName}</span>
                    <span className="chart-row-id">{row.forms[0].romanization}</span>
                  </div>
                  <div className="chart-row-cells">
                    {row.forms.map(({ char, romanization, order }) => {
                      const charId = `${row.id}_${order}`;
                      const ws = getWritingState(writingProgress, charId);
                      const mastered = unlocked && isWritingMastered(writingProgress, charId);
                      const attempted = unlocked && ws.attempts > 0 && !mastered;
                      const net = Math.max(0, ws.correct - ws.wrong);
                      return (
                        <button
                          key={charId}
                          className={`chart-cell ${!unlocked ? 'chart-cell-locked' : mastered ? 'wg-cell-mastered' : attempted ? 'wg-cell-attempted' : ''}`}
                          disabled={!unlocked}
                          onClick={() => unlocked && playCharAudio({ char, romanization, rowId: row.id, order, language: script.id, audioText: script.getAudioText?.(row) }, settings)}
                        >
                          <span className="chart-cell-char" dir={script.dir}>{char}</span>
                          <span className="chart-cell-rom">{romanization}</span>
                          {mastered && <span className="chart-cell-star"><Star size={11} strokeWidth={2.25} fill="currentColor" /></span>}
                          {attempted && (
                            <div className="chart-cell-bar">
                              <div
                                className="chart-cell-bar-fill wg-bar-fill"
                                style={{ width: `${Math.min((net / 3) * 100, 100)}%` }}
                              />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Writing Chart Modal ──────────────────────────────────────────────────────
function WritingChartModal({ writingProgress, recognitionProgress, settings, onClose, script, language }) {
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose(); }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="chart-modal-backdrop" onClick={onClose}>
      <div className="chart-modal-sheet" onClick={e => e.stopPropagation()}>
        <button className="chart-modal-close" onClick={onClose}><X size={16} strokeWidth={2.25} /> Close</button>
        <WritingProgressGrid
          writingProgress={writingProgress}
          recognitionProgress={recognitionProgress}
          settings={settings}
          script={script}
          language={language}
        />
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
const MODES = [
  { id: 'copy',     label: 'Copy',     icon: Copy },
  { id: 'quiz',     label: 'Quiz',     icon: PenLine },
  { id: 'progress', label: 'Progress', icon: Grid3x3 },
];
// Arabic keeps the same three tabs as Amharic, but Quiz means writing whole
// joined words (real Arabic writing); Copy stays single letters, the stage
// for learning a shape. There's no single-letter quiz for Arabic: the word
// quiz credits every letter shape it contains. (Decided 2026-12-18.)

export default function WritingPractice({ progress, initialMode = 'copy', language = DEFAULT_LANGUAGE }) {
  const script = getScript(language);
  const hasWords = !!script.splitWord && !!script.LEVEL_WORDS;
  const modes = MODES;
  const [mode, setMode] = useState(initialMode);
  useTrackActivity(`write:${mode}`, language);
  const [wordRound, setWordRound] = useState(0); // bumps to restart a Words session
  const [selectedLevels, setSelectedLevels]   = useState(() => new Set());
  const [writingProgress, setWritingProgress] = useState(() => loadWritingProgress());
  const prevUid = useRef(null);

  useEffect(() => {
    // Every visitor (guest or not) has a real uid, so this just re-syncs
    // whenever the active identity changes — no merge needed, cloud always
    // wins, since progress is never written anywhere but through the API.
    return onAuthChange(firebaseUser => {
      if (!firebaseUser) return; // brief bootstrap window; App.jsx handles it
      if (prevUid.current && prevUid.current !== firebaseUser.uid) {
        resetWritingProgress();
        setWritingProgress({});
      }
      prevUid.current = firebaseUser.uid;
      loadWritingProgressFromCloud().then(data => {
        // Bail if the signed-in identity changed while this fetch was in
        // flight — applying a stale response would leak one user's writing
        // history onto a different account.
        if (auth.currentUser?.uid !== firebaseUser.uid) return;
        setWritingProgress(data || {});
        saveWritingProgress(data || {});
      }).catch(() => {});
    });
  }, []);

  const unlockedLevels = script.LEVELS.filter(l => isLevelUnlocked(progress, l.level, language));
  const pool = buildPool(progress, selectedLevels, script, language);

  const stats = getWritingStats(pool, writingProgress);

  function handleModeChange(m) { setMode(m); }

  function toggleLevel(lvl) {
    setSelectedLevels(prev => {
      const next = new Set(prev);
      if (next.has(lvl)) {
        next.delete(lvl);
      } else {
        next.add(lvl);
      }
      return next;
    });
  }

  function handleResultSaved(updated, restart = false) {
    setWritingProgress(updated);
    if (restart) setWordRound(r => r + 1);
  }

  // Words for the selected (or all unlocked) levels
  const activeLevelNums = (selectedLevels.size === 0 ? unlockedLevels.map(l => l.level)
    : [...selectedLevels].filter(l => unlockedLevels.some(u => u.level === l)));
  const words = hasWords
    ? activeLevelNums.flatMap(l => (script.LEVEL_WORDS[l] || []).map(w => ({ ...w, language })))
    : [];


  if (unlockedLevels.length === 0 || pool.length === 0) {
    return (
      <div className="page">
        <h2 className="page-title"><PenLine size={22} className="page-title-icon" /> Writing Practice</h2>
        <div className="empty-state">
          Complete Level 1 recognition quizzes first to unlock writing practice.
        </div>
      </div>
    );
  }

  return (
    <div className={`page lang-${language}`}>
      <h2 className="page-title"><PenLine size={22} className="page-title-icon" /> Writing Practice</h2>

      {/* Mode tabs */}
      <div className="writing-mode-tabs">
        {modes.map(m => {
          const ModeIcon = m.icon;
          return (
            <button
              key={m.id}
              className={`writing-mode-tab ${mode === m.id ? 'active' : ''}`}
              onClick={() => handleModeChange(m.id)}
            >
              <ModeIcon size={15} strokeWidth={2.25} /> {m.label}
            </button>
          );
        })}
      </div>

      {/* Level selector — hidden in progress tab */}
      {mode !== 'progress' && (
        <div className="level-selector">
          <button
            className={`level-pill ${selectedLevels.size === 0 ? 'active' : ''}`}
            onClick={() => setSelectedLevels(new Set())}
          >All</button>
          {unlockedLevels.map(l => (
            <button
              key={l.level}
              className={`level-pill ${selectedLevels.has(l.level) ? 'active' : ''}`}
              onClick={() => toggleLevel(l.level)}
            >
              Lv {l.level}
            </button>
          ))}
        </div>
      )}

      {mode !== 'progress' && (
        <div className="writing-progress-bar-wrap">
          <div className="progress-bar">
            <div
              className="progress-bar-fill"
              style={{ width: `${stats.total > 0 ? (stats.mastered / stats.total) * 100 : 0}%` }}
            />
          </div>
          <span className="progress-label">
            {stats.mastered}/{stats.total} writing mastered
          </span>
        </div>
      )}

      {/* Sub-mode */}
      {mode === 'quiz' && hasWords && (
        <WordWritingMode
          key={`quiz-words-${[...selectedLevels].sort().join(',') || 'all'}-${wordRound}`}
          words={words}
          chars={pool}
          writingProgress={writingProgress}
          onResultSaved={handleResultSaved}
          settings={progress.settings}
          script={script}
        />
      )}
      {mode === 'copy' && (
        <CopyMode
          key={`copy-${language}-${[...selectedLevels].sort().join(',') || 'all'}`}
          chars={pool}
          words={words}
          writingProgress={writingProgress}
          recognitionProgress={progress}
          settings={progress.settings}
          script={script}
        />
      )}
      {mode === 'quiz' && !hasWords && (
        <WritingQuizMode
          key={`quiz-${language}-${[...selectedLevels].sort().join(',') || 'all'}`}
          chars={pool}
          writingProgress={writingProgress}
          onResultSaved={handleResultSaved}
          recognitionProgress={progress}
          settings={progress.settings}
          script={script}
          language={language}
        />
      )}
      {mode === 'progress' && (
        <WritingProgressGrid
          writingProgress={writingProgress}
          recognitionProgress={progress}
          settings={progress.settings}
          script={script}
          language={language}
        />
      )}
    </div>
  );
}
