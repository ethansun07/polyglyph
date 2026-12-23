import LigatureNote from './LigatureNote.jsx';
import { useState, useRef, useEffect, useCallback, Fragment } from 'react';
import { Volume2, VolumeX, Check, CheckCircle2, XCircle, Grid3x3, PartyPopper, Info } from 'lucide-react';
import { getScript, DEFAULT_LANGUAGE } from '../data/scripts.js';
import { loadDialect, dialectEntry } from '../utils/dialect.js';
import { recordAnswer } from '../utils/progress.js';
import { weightedRandomPick, buildQuizChoices, shuffle, sameAnswer, pickDistinctSounds } from '../utils/quiz.js';
import { playCharAudio } from '../utils/audio.js';
import { useEnterKey } from '../utils/useEnterKey.js';
import { useChoiceKeys } from '../utils/useChoiceKeys.js';
import { useSwipe } from '../utils/useSwipe.js';
import ChartModal from './ChartModal.jsx';
import MatchingGame from './MatchingGame.jsx';
import BreakApartStep, { getBreakApartWords } from './BreakApart.jsx';

// ─── Lesson structure ─────────────────────────────────────────────────────────
// intro → match (2 rounds) → quiz (10q) → audio (8q) → words → done
// audio step is skipped if no audio is available

const QUIZ_Q  = 5;
const AUDIO_Q = 5;

// ─── Audio availability check ─────────────────────────────────────────────────
function canPlayAudio(char) {
  return new Promise(resolve => {
    const audio = new Audio(`/audio/${char.rowId}_${char.order}.mp3`);
    audio.oncanplaythrough = () => resolve(true);
    audio.onerror          = () => resolve(false);
    setTimeout(() => resolve(false), 800);
  });
}

// ─── Sub-components ───────────────────────────────────────────────────────────

// Level 1 only, any script with FORMS_INTRO data (arabic.js, fidel.js):
// before any character is shown, explain why one letter has several forms.
// Card 1 shows one row's forms labeled, then one card per example word,
// broken into its characters with each one's form named.
function FormsIntroStep({ script, onStart, startAtEnd = false, finishLabel }) {
  const intro = script.FORMS_INTRO;
  const [idx, setIdx] = useState(0);
  // Optional direction card (Arabic) comes first, then shapes, then words
  const dirCards = intro.directionCard ? 1 : 0;
  const total = dirCards + 1 + intro.words.length;
  const isLast = idx === total - 1;
  // Coming back from the first letter card should land on the card the
  // learner just left (the last one), not restart from the top.
  useEffect(() => { if (startAtEnd) setIdx(total - 1); }, []); // eslint-disable-line
  const formName = order => (script.FORM_META.find(m => m.order === order)?.label || '') + (intro.labelSuffix || '');
  const formOf = (rowId, order) => script.getRowById(rowId).forms.find(f => f.order === order);
  const showcase = script.getRowById(intro.showcaseRowId);
  const showSound = intro.partSub === 'romanization';

  function next() { isLast ? onStart() : setIdx(i => i + 1); }
  useEnterKey(true, next);

  const isDirection = dirCards > 0 && idx === 0;
  const word = idx > dirCards ? intro.words[idx - dirCards - 1] : null;
  const dirParts = intro.directionCard ? script.splitWord?.(intro.directionCard.word) || [] : [];

  return (
    <div className="lesson-teach">
      <div className="lesson-teach-header">
        <span className="lesson-teach-level">{intro.heading} · {idx + 1}/{total}</span>
      </div>

      {isDirection ? (
        <div className="lesson-teach-card connect-card">
          <div className="connect-title">{intro.directionCard.title}</div>
          <div className="direction-demo">
            <div className="connect-word" dir="rtl">{intro.directionCard.word}</div>
            <div className="direction-arrow" aria-hidden="true">← read this way, starting on the right</div>
            <div className="connect-parts" dir="rtl">
              {dirParts.map((p, i) => (
                <div key={i} className="connect-form">
                  <span className="direction-step">{i + 1}</span>
                  <span className="connect-form-char">{p.letter}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="connect-text">{intro.directionCard.text}</p>
        </div>
      ) : !word ? (
        <div className="lesson-teach-card connect-card">
          <div className="connect-title">{intro.shapesTitle}</div>
          <p className="connect-text">{intro.shapesIntro}</p>
          {/* LTR on purpose: this is a list of forms, not a word, and it should
              read in the same order as the letter strip on the cards after it. */}
          <div className="connect-forms">
            {showcase.forms.map(f => (
              <div key={f.order} className="connect-form">
                <span className="connect-form-char" dir={script.dir}>{f.char}</span>
                {showSound && <span className="connect-form-rom">{f.romanization}</span>}
                <span className="connect-form-label">{formName(f.order)}</span>
              </div>
            ))}
          </div>
          <p className="connect-text">{intro.shapesOutro}</p>
        </div>
      ) : (
        <div className="lesson-teach-card connect-card">
          <div className="connect-title">{word.title || 'In a real word'}</div>
          <div className="connect-word" dir={script.dir}>{word.text}</div>
          <div className="connect-meaning">{word.reading ? <><b>{word.reading}</b> · </> : null}"{word.meaning}"</div>
          <div className="connect-parts" dir={script.dir}>
            {word.parts.map(([rowId, order], i) => {
              const f = formOf(rowId, order);
              return (
                <Fragment key={i}>
                  {i > 0 && <span className="connect-plus">+</span>}
                  <div className="connect-form">
                    <span className="connect-form-char">{f.char}</span>
                    {showSound && <span className="connect-form-rom">{f.romanization}</span>}
                    <span className="connect-form-label">{formName(order)}</span>
                    {!showSound && <span className="connect-form-base">{script.getRowById(rowId).baseName}</span>}
                  </div>
                </Fragment>
              );
            })}
          </div>
          <p className="connect-text">{word.note}</p>
          {word.group && (
            <>
              <div className="connect-group" dir={script.dir}>
                {word.group.rowIds.map((rowId, i) => (
                  <span key={rowId} className={`connect-group-letter ${i === 0 ? 'cgl-known' : ''}`}>
                    {script.getRowById(rowId).baseName}
                  </span>
                ))}
              </div>
              <p className="connect-text connect-group-text">{word.group.text}</p>
            </>
          )}
        </div>
      )}

      <div className="lesson-teach-actions">
        <button className="btn btn-secondary" onClick={() => setIdx(i => i - 1)} disabled={idx === 0}>← Back</button>
        <button className="btn btn-primary" onClick={next}>{isLast ? (finishLabel || intro.startLabel) : 'Next →'}</button>
      </div>
      <button className="lesson-skip-intro-link" onClick={onStart}>Skip</button>
    </div>
  );
}

function IntroStep({ level, progress, onStart, onBack, onShowForms, active = true, script }) {
  const dialect = loadDialect();
  const includeExtended = progress?.settings?.extendedChars || false;
  const rows = script.getLevelRows(level, includeExtended);
  const [rowIdx,  setRowIdx]  = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const settingsRef = useRef(progress?.settings);
  settingsRef.current = progress?.settings;

  const currentRow = rows[rowIdx];
  const rowChars   = currentRow
    ? currentRow.forms.map(f => {
        const meta = script.FORM_META.find(v => v.order === f.order);
        return {
          id:           `${currentRow.id}_${f.order}`,
          char:         f.char,
          romanization: f.romanization,
          order:        f.order,
          rowId:        currentRow.id,
          rowBaseName:  currentRow.baseName,
          vowelHint:    meta?.hint   || '',
          vowelSymbol:  meta?.symbol || '',
          formLabel:    meta?.label  || '',
          language:     script.id,
          audioText:    script.getAudioText?.(currentRow),
        };
      })
    : [];

  const currentChar = rowChars[charIdx];
  const isLastInRow = charIdx === rowChars.length - 1;
  const isLastRow   = rowIdx  === rows.length - 1;

  // Auto-play audio whenever the shown character changes
  useEffect(() => {
    if (currentChar) playCharAudio(currentChar, settingsRef.current ?? { audioEnabled: true });
  }, [currentChar?.id]); // eslint-disable-line

  function goToChar(rIdx, cIdx) {
    setRowIdx(rIdx);
    setCharIdx(cIdx);
  }

  // Follow-the-finger scrub: whichever letter square is under the touch
  // point becomes active in real time, not just on release.
  function handleStripTouch(e) {
    const touch = e.touches[0];
    if (!touch) return;
    const buttons = e.currentTarget.querySelectorAll('.lesson-teach-strip-btn');
    for (let i = 0; i < buttons.length; i++) {
      const rect = buttons[i].getBoundingClientRect();
      if (touch.clientX >= rect.left && touch.clientX < rect.right &&
          touch.clientY >= rect.top && touch.clientY < rect.bottom) {
        if (i !== charIdx) goToChar(rowIdx, i);
        break;
      }
    }
  }

  const isFirst = rowIdx === 0 && charIdx === 0;

  function prev() {
    if (isFirst && onBack) { onBack(); return; }
    if (charIdx > 0)  { goToChar(rowIdx, charIdx - 1);          return; }
    if (rowIdx > 0)   { goToChar(rowIdx - 1, rowChars.length - 1); return; }
  }

  function next() {
    if (!isLastInRow) { goToChar(rowIdx, charIdx + 1); return; }
    if (!isLastRow)   { goToChar(rowIdx + 1, 0);       return; }
    onStart();
  }

  useEnterKey(active && !!currentChar, next);
  const swipeHandlers = useSwipe(next, prev);

  if (!currentChar) return null;

  const nextLabel = isLastInRow && isLastRow ? 'Start Practice →'
    : isLastInRow ? 'Next Row →'
    : 'Next →';

  return (
    <div className="lesson-teach">
      <div className="lesson-teach-header">
        <span className="lesson-teach-level">Level {level} · Row {rowIdx + 1}/{rows.length}</span>
        <span className="lesson-teach-family"><span dir={script.dir}>{currentRow.baseName}</span> family</span>
      </div>

      {/* The old collapsible forms explainer lived here; the Level 1 intro
          (FormsIntroStep) replaced it. Later levels get a link back to it
          instead. Learn mode still keeps the collapsible box as reference. */}
      {onShowForms && (
        <button className="forms-refresh-link" onClick={onShowForms}>
          <Info size={14} strokeWidth={2.25} /> {script.FORMS_INTRO.heading}
        </button>
      )}

      <div className="lesson-teach-card" {...swipeHandlers}>
        <div className="lesson-teach-char" dir={script.dir}>{currentChar.char}</div>
        <div className="lesson-teach-rom">{currentChar.romanization}</div>
        {script.showFormLabel && currentChar.formLabel && (
          <div className="form-label-chip">{currentChar.formLabel}{script.formLabelSuffix || ''}</div>
        )}
        <div className="lesson-teach-hint">
          {currentChar.vowelSymbol ? `${currentChar.vowelSymbol} · ` : ''}{currentChar.vowelHint}
        </div>
        <button
          className="lesson-teach-audio"
          onClick={() => playCharAudio(currentChar, settingsRef.current ?? { audioEnabled: true })}
        >
          <Volume2 size={16} strokeWidth={2.25} /> Play sound
        </button>
      </div>

      {/* Row strip — all 7 chars, tap any to jump */}
{dialectEntry(currentRow?.dialectNotes, script.PHRASE_SET?.dialects, dialect) && (
        <div className="letter-dialect-note">{dialectEntry(currentRow.dialectNotes, script.PHRASE_SET.dialects, dialect)}</div>
      )}
      {currentRow?.wordFinalOnly && (
        <div className="nonconnector-tag">
          <b>End of a word only</b> · this letter only ever appears as the last letter of a word
        </div>
      )}
      {currentRow && script.isNonConnector?.(currentRow) && (
        <div className="nonconnector-tag">
          <b>Non-connector</b> · joins the letter before it, never the one after
        </div>
      )}
      {currentRow?.note && (
        <div className="row-note">{currentRow.note}</div>
      )}
      <LigatureNote row={currentRow} settings={settingsRef.current} />

      <div className="lesson-teach-strip" onTouchStart={handleStripTouch} onTouchMove={handleStripTouch}>
        {rowChars.map((c, i) => (
          <button
            key={c.id}
            className={`lesson-teach-strip-btn ${i === charIdx ? 'lts-active' : i < charIdx ? 'lts-seen' : ''}`}
            onClick={() => goToChar(rowIdx, i)}
            dir={script.dir}
          >
            {c.char}
          </button>
        ))}
      </div>

      {/* Row progress dots */}
      <div className="lesson-teach-rows-dots">
        {rows.map((_, i) => (
          <span
            key={i}
            className={`lesson-teach-row-dot ${i < rowIdx ? 'ltd-done' : i === rowIdx ? 'ltd-active' : 'ltd-upcoming'}`}
          />
        ))}
      </div>

      <div className="lesson-teach-actions">
        <button className="btn btn-secondary" onClick={prev} disabled={isFirst && !onBack}>← Back</button>
        <button className="btn btn-primary" onClick={next}>{nextLabel}</button>
      </div>
      <button className="lesson-skip-intro-link" onClick={onStart}>Skip intro</button>
    </div>
  );
}

function MatchStep({ chars, progress, round, totalRounds, audioMode, onComplete, script }) {
  const [cantListen, setCantListen] = useState(false);
  const sub = audioMode && !cantListen
    ? <>Tap <Volume2 size={13} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /> to hear the sound, then tap the matching character on the right.</>
    : audioMode
    ? 'Tap the romanization, then tap the matching character on the right.'
    : 'Tap a character and then its romanization to match them.';
  return (
    <div className="lesson-step">
      <div className="page-title-row">
        <h2 className="page-title">Match the pairs</h2>
        <span className="lesson-step-round">Round {round} of {totalRounds}</span>
      </div>
      <p className="page-sub">{sub}</p>
      <MatchingGame chars={chars} progress={progress} onComplete={onComplete} audioMode={audioMode} cantListen={cantListen} dir={script.dir} />
      {audioMode && (
        <button className="cant-listen-btn" onClick={() => setCantListen(v => !v)}>
          {cantListen ? <><Volume2 size={14} strokeWidth={2.25} /> I can listen now</> : <><VolumeX size={14} strokeWidth={2.25} /> Can't listen now</>}
        </button>
      )}
    </div>
  );
}

function QuizStep({ chars, progress, onProgressUpdate, onComplete, script, language = DEFAULT_LANGUAGE }) {
  const [seenIds, setSeenIds] = useState(() => new Set());
  const [q, setQ]             = useState(() => buildQ(chars, progress, new Set()));
  const [chosen, setChosen]   = useState(null);
  const [count, setCount]     = useState(0);
  const [score, setScore]     = useState(0);
  const [showChart, setShowChart] = useState(false);
  const progressRef           = useRef(progress);

  progressRef.current = progress;

  function buildQ(pool, prog, excludeIds) {
    const unseen  = pool.filter(c => !excludeIds.has(c.id));
    const pickFrom = unseen.length > 0 ? unseen : pool;
    const char    = weightedRandomPick(pickFrom, prog);
    const choices = buildQuizChoices(char, pool);
    return { char, choices };
  }

  function handleAnswer(choice) {
    if (chosen !== null) return;
    setChosen(choice);
    const isCorrect = choice === q.char.romanization;
    if (isCorrect) playCharAudio(q.char, progressRef.current.settings);
    if (isCorrect) setScore(s => s + 1);
    onProgressUpdate(recordAnswer(progressRef.current, q.char.id, isCorrect, language));
  }

  function handleNext() {
    const newCount = count + 1;
    if (newCount >= QUIZ_Q) { onComplete(score, QUIZ_Q); return; }
    setCount(newCount);
    const newSeen = new Set([...seenIds, q.char.id]);
    setSeenIds(newSeen);
    setQ(buildQ(chars, progressRef.current, newSeen));
    setChosen(null);
  }

  const answered   = chosen !== null;
  const isCorrect  = answered && chosen === q.char.romanization;

  useEnterKey(answered && !showChart, handleNext);
  useChoiceKeys(!answered, q.choices.length, i => handleAnswer(q.choices[i]));

  return (
    <div className="lesson-step">
      {showChart && <ChartModal progress={progress} onClose={() => setShowChart(false)} language={language} />}
      <div className="page-title-row">
        <h2 className="page-title">Read the character</h2>
        {answered && <button className="chart-peek-btn" onClick={() => setShowChart(true)}><Grid3x3 size={15} strokeWidth={2.25} /> Chart</button>}
      </div>
      <div className="score-bar">
        <span className="score-correct">{score} <Check size={14} strokeWidth={2.5} style={{ verticalAlign: 'middle' }} /></span>
        <span className="score-total">/ {count + (answered ? 1 : 0)}</span>
        <span className="session-progress-pill">{count + (answered ? 1 : 0)}/{QUIZ_Q}</span>
      </div>

      <div className={`quiz-card ${answered ? (isCorrect ? 'quiz-correct' : 'quiz-wrong') : ''}`}>
        <p className="quiz-prompt">What sound does this character make?</p>
        <div className="quiz-char" dir={script.dir}>{q.char.char}</div>

        {answered && <button className="quiz-audio-btn" onClick={() => playCharAudio(q.char, progressRef.current.settings)}><Volume2 size={20} strokeWidth={2.25} /></button>}
      </div>

      <div className="choice-grid">
        {q.choices.map(c => {
          let cls = 'choice-btn';
          if (answered) {
            if (c === q.char.romanization) cls += ' choice-correct';
            else if (c === chosen)         cls += ' choice-wrong';
            else                           cls += ' choice-dim';
          }
          return (
            <button key={c} className={cls} onClick={() => handleAnswer(c)} disabled={answered}>
              {c}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className={`feedback-box ${isCorrect ? 'feedback-correct' : 'feedback-wrong'}`}>
          {isCorrect
            ? <><CheckCircle2 size={17} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /> <bdi dir={script.dir}>{q.char.char}</bdi> = {q.char.romanization}</>
            : <><XCircle size={17} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /> <bdi dir={script.dir}>{q.char.char}</bdi> = {q.char.romanization} (you chose "{chosen}")</>}
        </div>
      )}
      {answered && (
        <div className="quiz-next-bar">
          <button className="btn btn-primary btn-next" onClick={handleNext}>
            {count + 1 >= QUIZ_Q ? 'Continue →' : 'Next →'}
          </button>
        </div>
      )}
    </div>
  );
}

function AudioStep({ chars, progress, onProgressUpdate, onComplete, script, language = DEFAULT_LANGUAGE }) {
  const available  = chars.filter(c => c.rowId && c.order);
  const [seenIds, setSeenIds]     = useState(() => new Set());
  const [q, setQ]                 = useState(() => buildAudioQ(available, progress, new Set()));
  const [chosen, setChosen]       = useState(null);
  const [count, setCount]         = useState(0);
  const [score, setScore]         = useState(0);
  const [cantListen, setCantListen] = useState(false);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  function buildAudioQ(pool, prog, excludeIds) {
    const unseen = pool.filter(c => !excludeIds.has(c.id));
    const pickFrom = unseen.length > 0 ? unseen : pool;
    const char = weightedRandomPick(pickFrom, prog);
    if (!char) return null;
    // Wrong answers must actually be wrong (not another form of the same
    // letter, or a sound-alike) and must all sound different from each other.
    const usable  = c => c.id !== char.id && !sameAnswer(c, char);
    const sameRow = pool.filter(c => c.rowId === char.rowId && usable(c));
    const others  = pool.filter(c => c.rowId !== char.rowId && usable(c));
    const picks   = pickDistinctSounds([...shuffle(sameRow).slice(0, 2), ...shuffle(others)], 3);
    const choices = shuffle([char, ...picks]);
    return { char, choices };
  }

  // Auto-play audio when question changes, but only if not in cantListen mode.
  // isFirstQ flips inside the timeout callback (not when scheduling it) so that
  // React StrictMode's dev-only mount→cleanup→remount cycle can't cancel the
  // delayed timeout and then silently fall through to a 0ms one on remount.
  const isFirstQ = useRef(true);
  useEffect(() => {
    if (!q || cantListen) return;
    const delay = isFirstQ.current ? 800 : 0;
    const t = setTimeout(() => {
      isFirstQ.current = false;
      playCharAudio(q.char, progressRef.current?.settings);
    }, delay);
    return () => clearTimeout(t);
  }, [q]); // eslint-disable-line

  function replay() {
    playCharAudio(q.char, progressRef.current.settings);
  }

  function handleAnswer(choice) {
    if (chosen !== null) return;
    setChosen(choice.id);
    const isCorrect = choice.id === q.char.id;
    if (isCorrect) setScore(s => s + 1);
    onProgressUpdate(recordAnswer(progressRef.current, q.char.id, isCorrect, language));
  }

  function handleNext() {
    const newCount = count + 1;
    if (newCount >= AUDIO_Q) { onComplete(score, AUDIO_Q); return; }
    setCount(newCount);
    const newSeen = new Set([...seenIds, q.char.id]);
    setSeenIds(newSeen);
    setQ(buildAudioQ(available, progressRef.current, newSeen) ?? q);
    setChosen(null);
  }

  const answered  = chosen !== null;
  const isCorrect = answered && chosen === q.char.id;

  useEnterKey(answered, handleNext);
  useChoiceKeys(!answered, q.choices.length, i => handleAnswer(q.choices[i]));

  return (
    <div className="lesson-step">
      <div className="page-title-row">
        <h2 className="page-title">{cantListen ? 'Read & identify' : 'Listen & identify'}</h2>
      </div>
      <div className="score-bar">
        <span className="score-correct">{score} <Check size={14} strokeWidth={2.5} style={{ verticalAlign: 'middle' }} /></span>
        <span className="score-total">/ {count + (answered ? 1 : 0)}</span>
        <span className="session-progress-pill">{count + (answered ? 1 : 0)}/{AUDIO_Q}</span>
      </div>

      <div className={`quiz-card ${answered ? (isCorrect ? 'quiz-correct' : 'quiz-wrong') : ''}`}>
        {cantListen ? (
          <>
            <p className="quiz-prompt">Which character makes this sound?</p>
            <div className="audio-step-romanization">{q.char.romanization}</div>
          </>
        ) : (
          <>
            <p className="quiz-prompt">Which character makes this sound?</p>
            <button className="audio-step-play" onClick={replay}><Volume2 size={16} strokeWidth={2.25} /> Play again</button>
          </>
        )}
        {answered && (
          <div className="audio-step-reveal">
            <bdi dir={script.dir}>{q.char.char}</bdi> = {q.char.romanization}
          </div>
        )}
      </div>

      <div className="choice-grid">
        {q.choices.map(c => {
          let cls = 'choice-btn choice-btn-char';
          if (answered) {
            if (c.id === q.char.id) cls += ' choice-correct';
            else if (c.id === chosen) cls += ' choice-wrong';
            else cls += ' choice-dim';
          }
          return (
            <button key={c.id} className={cls} onClick={() => handleAnswer(c)} disabled={answered} dir={script.dir}>
              {c.char}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="quiz-next-bar">
          <button className="btn btn-primary btn-next" onClick={handleNext}>
            {count + 1 >= AUDIO_Q ? 'Continue →' : 'Next →'}
          </button>
        </div>
      )}

      <button className="cant-listen-btn" onClick={() => setCantListen(v => !v)}>
        {cantListen ? <><Volume2 size={14} strokeWidth={2.25} /> I can listen now</> : <><VolumeX size={14} strokeWidth={2.25} /> Can't listen now</>}
      </button>
    </div>
  );
}

function DoneStep({ scores, onDone }) {
  const total  = scores.reduce((s, x) => s + x.total, 0);
  const correct = scores.reduce((s, x) => s + x.score, 0);
  const pct    = total > 0 ? Math.round((correct / total) * 100) : 0;

  return (
    <div className="lesson-done">
      <div className="lesson-done-icon"><PartyPopper size={44} strokeWidth={1.75} /></div>
      <div className="lesson-done-title">Lesson complete!</div>
      <div className="lesson-done-score">{correct}/{total} correct ({pct}%)</div>
      <div className="lesson-done-breakdown">
        {scores.map(s => (
          <div key={s.label} className="lesson-done-row">
            <span>{s.label}</span>
            <span>{s.score}/{s.total}</span>
          </div>
        ))}
      </div>
      <button className="btn btn-primary btn-xl" onClick={onDone}>Back to home</button>
    </div>
  );
}

// ─── Main orchestrator ────────────────────────────────────────────────────────

export default function LessonMode({ level, progress, onProgressUpdate, onDone, language = DEFAULT_LANGUAGE }) {
  const script = getScript(language);
  const includeExtended = progress?.settings?.extendedChars || false;
  const chars = script.getLevelChars(level, includeExtended);

  // Latest progress, so several answers recorded in a row (one per letter in
  // Break it apart) build on each other instead of each starting from a stale prop.
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const hasFormsIntro = level === 1 && !!script.FORMS_INTRO;
  const [phase, setPhase]   = useState(() => (hasFormsIntro ? 'forms' : 'intro'));
  // True once the learner has moved past the forms intro, so returning to it
  // (Back on the first letter card) opens its last card instead of card 1.
  const [formsSeen, setFormsSeen] = useState(false);
  const [revisitingForms, setRevisitingForms] = useState(false);
  const [scores, setScores] = useState([]);

  const [matchBatches] = useState(() => {
    // Each round needs 4 chars with 4 different answers (Arabic rows are all
    // one sound across their positional forms). Round 2 prefers chars not
    // used in round 1, falling back to a fresh draw if there aren't enough.
    const s = shuffle([...chars]);
    const first = pickDistinctSounds(s, 4);
    const rest = s.filter(c => !first.includes(c));
    const second = pickDistinctSounds(rest, 4);
    return [first, second.length >= 4 ? second : pickDistinctSounds(shuffle([...chars]), 4)];
  });

  // Arabic only, and only for levels that have words: connected reading
  // practice (see BreakApart.jsx).
  const hasBreak = !!script.splitWord && getBreakApartWords(script, level).length > 0;
  const steps = ['intro', 'match1', 'match2', 'quiz', 'audio', ...(hasBreak ? ['break'] : []), 'done'];

  function stepLabel(p) {
    switch (p) {
      case 'match1':
      case 'match2': return 'Matching';
      case 'quiz':   return 'Quiz';
      case 'audio':  return 'Listen';
      case 'words':  return 'Reading';
      case 'break':  return 'Break it apart';
      default:       return '';
    }
  }

  const practiceSteps = steps.filter(s => !['intro', 'done'].includes(s));
  const currentIdx    = practiceSteps.indexOf(phase);

  function addScore(label, score, total) {
    setScores(prev => [...prev, { label, score, total }]);
  }

  function advance(nextPhase) {
    if (phase === 'forms') setFormsSeen(true);
    setPhase(nextPhase);
  }

  if (phase === 'forms') {
    return (
      <div className={`page lang-${language}`}>
        <FormsIntroStep script={script} onStart={() => advance('intro')} startAtEnd={formsSeen} />
      </div>
    );
  }

  if (phase === 'intro') {
    // Levels 2+: the forms intro opens on top of the letter cards from a
    // link. IntroStep stays mounted (just hidden) so the learner returns to
    // the exact letter they left, not row 1.
    const canRevisitForms = level > 1 && !!script.FORMS_INTRO;
    return (
      <div className={`page lang-${language}`}>
        {revisitingForms && (
          <FormsIntroStep script={script} onStart={() => setRevisitingForms(false)} finishLabel="Back to the lesson →" />
        )}
        <div style={revisitingForms ? { display: 'none' } : undefined}>
          <IntroStep
            level={level}
            progress={progress}
            onStart={() => advance('match1')}
            onBack={hasFormsIntro ? () => advance('forms') : undefined}
            onShowForms={canRevisitForms ? () => setRevisitingForms(true) : undefined}
            active={!revisitingForms}
            script={script}
          />
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className="page">
        <DoneStep scores={scores} onDone={onDone} />
      </div>
    );
  }

  return (
    <div className={`page lang-${language}`}>
      {/* Step progress bar */}
      <div className="lesson-steps-bar">
        {practiceSteps.map((s, i) => (
          <div
            key={s}
            className={`lesson-step-dot ${i < currentIdx ? 'lsd-done' : i === currentIdx ? 'lsd-active' : 'lsd-upcoming'}`}
            title={stepLabel(s)}
          />
        ))}
      </div>
      {phase === 'match1' && (
        <MatchStep
          chars={matchBatches[0]}
          progress={progress}
          round={1}
          totalRounds={2}
          script={script}
          onComplete={(errors) => {
            addScore('Match round 1', Math.max(0, 4 - errors), 4);
            advance('match2');
          }}
        />
      )}

      {phase === 'match2' && (
        <MatchStep
          chars={matchBatches[1]}
          progress={progress}
          round={2}
          totalRounds={2}
          audioMode
          script={script}
          onComplete={(errors) => {
            addScore('Match round 2', Math.max(0, 4 - errors), 4);
            advance('quiz');
          }}
        />
      )}

      {phase === 'quiz' && (
        <QuizStep
          chars={chars}
          progress={progress}
          onProgressUpdate={onProgressUpdate}
          script={script}
          language={language}
          onComplete={(score, total) => {
            addScore('Read', score, total);
            advance('audio');
          }}
        />
      )}

      {phase === 'audio' && (
        <AudioStep
          chars={chars}
          progress={progress}
          onProgressUpdate={onProgressUpdate}
          script={script}
          language={language}
          onComplete={(score, total) => {
            addScore('Listen', score, total);
            advance(hasBreak ? 'break' : 'done');
          }}
        />
      )}

      {phase === 'break' && (
        <BreakApartStep
          script={script}
          level={level}
          onLetter={(part, firstTry) => {
            progressRef.current = recordAnswer(progressRef.current, part.charId, firstTry, language);
            onProgressUpdate(progressRef.current);
          }}
          onComplete={(score, total) => {
            addScore('Break it apart', score, total);
            advance('done');
          }}
        />
      )}
    </div>
  );
}
