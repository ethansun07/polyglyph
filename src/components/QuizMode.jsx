import { useState, useRef, useEffect } from 'react';
import { HelpCircle, Grid3x3, Eye, Volume2, Check, CheckCircle2, XCircle } from 'lucide-react';
import { getScript, DEFAULT_LANGUAGE } from '../data/scripts.js';
import { isLevelUnlocked, recordAnswer } from '../utils/progress.js';
import {
  weightedRandomPick,
  buildQuizChoices,
  pickReverseChar,
  buildReverseChoices,
} from '../utils/quiz.js';
import { playCharAudio } from '../utils/audio.js';
import { useEnterKey } from '../utils/useEnterKey.js';
import { useChoiceKeys } from '../utils/useChoiceKeys.js';
import SessionSummary, { SESSION_SIZE } from './SessionSummary.jsx';
import { BreakApartWord, getBreakApartWords, getListenWords } from './BreakApart.jsx';
import ChartModal from './ChartModal.jsx';

const QUIZ_MODES = [
  { id: 'forward', label: 'Forward', icon: Eye },
  { id: 'audio',   label: 'Audio',   icon: Volume2 },
];

function buildPool(selectedLevels, unlockedLevels, includeExtended, script) {
  const unlockedNums = unlockedLevels.map(l => l.level);
  const activeNums = selectedLevels.size === 0
    ? unlockedNums
    : [...selectedLevels].filter(l => unlockedNums.includes(l));
  return script.getAllChars(includeExtended).filter(c => {
    const lvl = script.LEVELS.find(l => l.rowIds.includes(c.rowId));
    return lvl && activeNums.includes(lvl.level);
  });
}

function pickMode(modes) {
  const arr = [...modes];
  return arr[Math.floor(Math.random() * arr.length)];
}

// Arabic only: about 1 in 4 questions is a whole joined word to break apart
// (see BreakApart.jsx), drawn from the levels being quizzed that have words.
const WORD_QUESTION_SHARE = 0.25;

function activeLevelNums(selectedLevels, unlockedLevels) {
  const unlockedNums = unlockedLevels.map(l => l.level);
  return selectedLevels.size === 0 ? unlockedNums : [...selectedLevels].filter(l => unlockedNums.includes(l));
}

// words: { read, listen } lists. A word question follows the quiz mode: in
// Forward (reading) you see the joined word and tap its letters; in Audio
// (listening) you hear it and tap the letters you hear. With both modes on,
// each word question picks one, like the letter questions do.
function buildQuestion(pool, questionPool, progress, modes, words = { read: [], listen: [] }, lastWordId = null) {
  if (pool.length < 4) return null;
  const listen = words.listen.length > 0 && pickMode(modes) === 'audio';
  const wordPool = (listen ? words.listen : words.read).filter(w => w.id !== lastWordId);
  if (wordPool.length > 0 && Math.random() < WORD_QUESTION_SHARE) {
    // nonce: stable React key for this one question, even if the same word comes up again later
    return { type: 'words', listen, word: wordPool[Math.floor(Math.random() * wordPool.length)], nonce: Math.random() };
  }
  const mode = pickMode(modes);
  if (mode === 'forward') {
    const char = weightedRandomPick(questionPool, progress);
    if (!char) return null;
    return { type: 'forward', char, choices: buildQuizChoices(char, pool) };
  }
  for (let i = 0; i < 20; i++) {
    const char = pickReverseChar(questionPool, progress);
    if (!char) break;
    const choices = buildReverseChoices(char, pool);
    if (choices) return { type: 'audio', char, choices };
  }
  // Audio mode couldn't build a fair question — e.g. every remaining
  // candidate has a same-sound sibling elsewhere in the unlocked pool
  // (buildReverseChoices rejects those). Fall back to a forward question
  // instead of dead-ending the whole quiz session.
  const char = weightedRandomPick(questionPool, progress);
  if (!char) return null;
  return { type: 'forward', char, choices: buildQuizChoices(char, pool) };
}

export default function QuizMode({ progress, onProgressUpdate, initialLevel, onDone, language = DEFAULT_LANGUAGE }) {
  const script = getScript(language);
  // Frozen at session start — new chars don't enter the pool mid-quiz
  const sessionUnlockedRef = useRef(script.LEVELS.filter(l => isLevelUnlocked(progress, l.level, language)));
  const [selectedLevels, setSelectedLevels] = useState(
    () => initialLevel ? new Set([initialLevel]) : new Set()
  );
  const selectedLevelsRef = useRef(selectedLevels);
  selectedLevelsRef.current = selectedLevels;

  const [enabledModes, setEnabledModes] = useState(() => new Set(['forward']));
  const enabledModesRef = useRef(enabledModes);
  enabledModesRef.current = enabledModes;

  const [preSessionProgress, setPreSessionProgress] = useState(() => progress);
  const [selected, setSelected]       = useState(null);
  const [sessionLog, setSessionLog]   = useState([]);
  const [showSummary, setShowSummary] = useState(false);
  const [showChart, setShowChart]     = useState(false);
  const [seenInSession, setSeenInSession] = useState(() => new Set());
  const seenInSessionRef = useRef(seenInSession);
  seenInSessionRef.current = seenInSession;

  const includeExtended = progress?.settings?.extendedChars || false;
  const pool = buildPool(selectedLevels, sessionUnlockedRef.current, includeExtended, script);
  // Words for whichever levels are being quizzed (empty for Amharic)
  const wordsFor = levels => {
    if (!script.splitWord) return { read: [], listen: [] };
    const lv = activeLevelNums(levels, sessionUnlockedRef.current);
    return {
      read: lv.flatMap(l => getBreakApartWords(script, l)),
      listen: lv.flatMap(l => getListenWords(script, l)),
    };
  };
  const [q, setQ] = useState(() => buildQuestion(pool, pool, progress, new Set(['forward']), wordsFor(selectedLevels)));
  const [wordResult, setWordResult] = useState(null); // null until the word is finished, then { missed }
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const settingsRef = useRef(progress.settings);
  settingsRef.current = progress.settings;

  const isFirstAudio = useRef(true);
  useEffect(() => {
    if (q?.type !== 'audio') { isFirstAudio.current = true; return; }
    const delay = isFirstAudio.current ? 800 : 0;
    const t = setTimeout(() => {
      isFirstAudio.current = false;
      playCharAudio(q.char, settingsRef.current);
    }, delay);
    return () => clearTimeout(t);
  }, [q]);

  // Per-letter entries from Break-it-apart words aren't separate questions
  const sessionQuestions = sessionLog.filter(e => !e.letterOnly);
  const sessionCorrect = sessionQuestions.filter(e => e.wasCorrect).length;
  const sessionTotal   = sessionQuestions.length;

  function nextQuestion(updatedProgress, excludeId = null) {
    const freshPool = buildPool(selectedLevelsRef.current, sessionUnlockedRef.current, settingsRef.current?.extendedChars || false, script);
    const seen = seenInSessionRef.current;
    const unseen = freshPool.filter(c => !seen.has(c.id) && c.id !== excludeId);
    const questionPool = unseen.length > 0 ? unseen : freshPool.filter(c => c.id !== excludeId);
    setQ(buildQuestion(freshPool, questionPool, updatedProgress || progress, enabledModesRef.current,
      wordsFor(selectedLevelsRef.current), q?.type === 'words' ? q.word.id : null));
    setSelected(null);
    setWordResult(null);
  }

  // Break-it-apart word: each letter found counts toward mastering that exact
  // shape (right only if found on the first tap), and the word as a whole
  // counts as one of the session's questions.
  function handleWordLetter(part, firstTry) {
    progressRef.current = recordAnswer(progressRef.current, part.charId, firstTry, language);
    onProgressUpdate(progressRef.current);
    setSessionLog(log => [...log, { charId: part.charId, char: part.formChar, romanization: part.romanization, wasCorrect: firstTry, letterOnly: true }]);
  }

  function handleWordDone(missed) {
    setWordResult({ missed });
    setSelected('word-done');
    setSessionLog(log => [...log, { charId: `word:${q.word.id}`, char: q.word.text, romanization: q.word.meaning, wasCorrect: !missed, isWord: true }]);
  }

  function handleForwardAnswer(choice) {
    if (selected !== null) return;
    setSelected(choice);
    const wasCorrect = choice === q.char.romanization;
    setSessionLog(log => [...log, { charId: q.char.id, char: q.char.char, romanization: q.char.romanization, wasCorrect }]);
    setSeenInSession(s => { const n = new Set(s); n.add(q.char.id); return n; });
    const updated = recordAnswer(progress, q.char.id, wasCorrect, language);
    onProgressUpdate(updated);
    if (wasCorrect) playCharAudio(q.char, progress.settings);
  }

  function handleCharAnswer(charObj) {
    if (selected !== null) return;
    setSelected(charObj.id);
    const wasCorrect = charObj.id === q.char.id;
    setSessionLog(log => [...log, { charId: q.char.id, char: q.char.char, romanization: q.char.romanization, wasCorrect }]);
    setSeenInSession(s => { const n = new Set(s); n.add(q.char.id); return n; });
    const updated = recordAnswer(progress, q.char.id, wasCorrect, language);
    onProgressUpdate(updated);
    if (wasCorrect) playCharAudio(q.char, progress.settings);
  }

  function handleNext() {
    if (sessionTotal >= SESSION_SIZE) { setShowSummary(true); return; }
    nextQuestion(undefined, q.char?.id);
  }

  function toggleMode(m) {
    if (enabledModes.has(m) && enabledModes.size === 1) return;
    const next = new Set(enabledModes);
    if (next.has(m)) next.delete(m); else next.add(m);
    enabledModesRef.current = next;
    setEnabledModes(next);
    const freshPool = buildPool(selectedLevelsRef.current, sessionUnlockedRef.current, settingsRef.current?.extendedChars || false, script);
    const seen = seenInSessionRef.current;
    const unseen = freshPool.filter(c => !seen.has(c.id));
    const questionPool = unseen.length > 0 ? unseen : freshPool;
    setQ(buildQuestion(freshPool, questionPool, progress, next, wordsFor(selectedLevelsRef.current)));
    setSelected(null);
    setWordResult(null);
  }

  function toggleLevel(lvl) {
    setSelectedLevels(prev => {
      const next = new Set(prev);
      if (next.has(lvl)) next.delete(lvl); else next.add(lvl);
      const freshPool = buildPool(next, sessionUnlockedRef.current, settingsRef.current?.extendedChars || false, script);
      setQ(buildQuestion(freshPool, freshPool, progress, enabledModesRef.current, wordsFor(next)));
      setSelected(null);
      setWordResult(null);
      setSeenInSession(new Set());
      return next;
    });
  }

  function selectAll() {
    const empty = new Set();
    setSelectedLevels(empty);
    const freshPool = buildPool(empty, sessionUnlockedRef.current, settingsRef.current?.extendedChars || false, script);
    setQ(buildQuestion(freshPool, freshPool, progress, enabledModesRef.current, wordsFor(empty)));
    setSelected(null);
    setWordResult(null);
    setSeenInSession(new Set());
  }

  const currentType = q?.type;
  const answered = selected !== null;
  const wasCorrect = answered && (
    currentType === 'words' ? !wordResult?.missed
      : currentType === 'forward' ? selected === q.char.romanization : selected === q.char.id
  );
  const isLastQuestion = sessionTotal >= SESSION_SIZE;

  useEnterKey(answered && !showChart && !showSummary, handleNext);
  useChoiceKeys(!answered && !!q && currentType !== 'words', q?.choices?.length ?? 0, i => {
    const choice = q.choices[i];
    if (currentType === 'forward') handleForwardAnswer(choice);
    else handleCharAnswer(choice);
  });

  if (!q) {
    return (
      <div className="page">
        <h2 className="page-title"><HelpCircle size={22} className="page-title-icon" /> Quiz</h2>
        <div className="empty-state">
          Not enough characters unlocked yet.<br />
          Complete Learn mode first!
        </div>
      </div>
    );
  }

  if (showSummary) {
    const newlyUnlockedLevels = script.LEVELS
      .filter(l => !sessionUnlockedRef.current.some(s => s.level === l.level) && isLevelUnlocked(progress, l.level, language))
      .map(l => l.level);
    return (
      <SessionSummary
        sessionLog={sessionLog}
        preSessionProgress={preSessionProgress}
        currentProgress={progress}
        newlyUnlockedLevels={newlyUnlockedLevels}
        language={language}
        onKeepGoing={() => {
          // Reset session snapshot so next session detects future unlocks correctly
          sessionUnlockedRef.current = script.LEVELS.filter(l => isLevelUnlocked(progress, l.level, language));
          setPreSessionProgress(progress);
          setSessionLog([]);
          setShowSummary(false);
          setSeenInSession(new Set());
          nextQuestion(progress, q.char?.id);
        }}
        onDone={onDone}
      />
    );
  }

  return (
    <div className={`page quiz-page lang-${language}`}>
      {showChart && <ChartModal progress={progress} onClose={() => setShowChart(false)} language={language} />}
      <div className="page-title-row">
        <h2 className="page-title"><HelpCircle size={22} className="page-title-icon" /> Quiz</h2>
        {answered && <button className="chart-peek-btn" onClick={() => setShowChart(true)}><Grid3x3 size={15} strokeWidth={2.25} /> Chart</button>}
      </div>

      {/* Mode toggles */}
      <div className="level-selector">
        {QUIZ_MODES.map(m => {
          const ModeIcon = m.icon;
          return (
            <button
              key={m.id}
              className={`level-pill ${enabledModes.has(m.id) ? 'active' : ''}`}
              onClick={() => toggleMode(m.id)}
            >
              <ModeIcon size={15} strokeWidth={2.25} /> {m.label}
            </button>
          );
        })}
      </div>

      {/* Level filter */}
      <div className="level-selector">
        <button
          className={`level-pill ${selectedLevels.size === 0 ? 'active' : ''}`}
          onClick={selectAll}
        >All</button>
        {sessionUnlockedRef.current.map(l => (
          <button
            key={l.level}
            className={`level-pill ${selectedLevels.has(l.level) ? 'active' : ''}`}
            onClick={() => toggleLevel(l.level)}
          >Lv {l.level}</button>
        ))}
      </div>

      {/* Score bar */}
      <div className="score-bar">
        <span className="score-correct">{sessionCorrect} <Check size={14} strokeWidth={2.5} style={{ verticalAlign: 'middle' }} /></span>
        <span className="score-total">/ {sessionTotal}</span>
        {sessionTotal > 0 && (
          <span className="score-pct">{Math.round((sessionCorrect / sessionTotal) * 100)}%</span>
        )}
        <span className="session-progress-pill">{sessionTotal}/{SESSION_SIZE}</span>
      </div>

      {/* Forward: show fidel → pick romanization */}
      {currentType === 'forward' && (
        <>
          <div className={`quiz-card ${answered ? (wasCorrect ? 'quiz-correct' : 'quiz-wrong') : ''}`}>
            <p className="quiz-prompt">What sound does this character make?</p>
            <div className="quiz-char" dir={script.dir}>{q.char.char}</div>
            {answered && (
              <button className="quiz-audio-btn" onClick={() => playCharAudio(q.char, progress.settings)}>
                <Volume2 size={20} strokeWidth={2.25} />
              </button>
            )}
          </div>
          <div className="choice-grid">
            {q.choices.map(choice => {
              let cls = 'choice-btn';
              if (answered) {
                if (choice === q.char.romanization) cls += ' choice-correct';
                else if (choice === selected)        cls += ' choice-wrong';
                else                                 cls += ' choice-dim';
              }
              return (
                <button key={choice} className={cls} onClick={() => handleForwardAnswer(choice)} disabled={answered}>
                  {choice}
                </button>
              );
            })}
          </div>
          {answered && (
            <div className={`feedback-box ${wasCorrect ? 'feedback-correct' : 'feedback-wrong'}`}>
              {wasCorrect
                ? <><CheckCircle2 size={17} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /> Correct! <bdi dir={script.dir}>{q.char.char}</bdi> = {q.char.romanization}</>
                : <><XCircle size={17} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /> Not quite. <bdi dir={script.dir}>{q.char.char}</bdi> = {q.char.romanization} (you chose "{selected}")</>
              }
              {q.char.note && <p className="feedback-note">{q.char.note}</p>}
            </div>
          )}
        </>
      )}

      {/* Words (Arabic): break a joined word into its letters */}
      {currentType === 'words' && (
        <BreakApartWord key={q.nonce} script={script} word={q.word} listen={q.listen} settings={progress.settings} onLetter={handleWordLetter} onDone={handleWordDone} />
      )}

      {/* Audio: hear sound → pick fidel */}
      {currentType === 'audio' && (
        <>
          <div className={`quiz-card ${answered ? (wasCorrect ? 'quiz-correct' : 'quiz-wrong') : ''}`}>
            <p className="quiz-prompt">Which character makes this sound?</p>
            <button className="audio-step-play" onClick={() => playCharAudio(q.char, progress.settings)}>
              <Volume2 size={16} strokeWidth={2.25} /> Play again
            </button>
            {answered && (
              <div className="audio-step-reveal"><bdi dir={script.dir}>{q.char.char}</bdi> = {q.char.romanization}</div>
            )}
          </div>
          <div className="choice-grid choice-grid-fidel">
            {q.choices.map(c => {
              let cls = 'choice-btn choice-fidel';
              if (answered) {
                if (c.id === q.char.id) cls += ' choice-correct';
                else if (c.id === selected) cls += ' choice-wrong';
                else cls += ' choice-dim';
              }
              return (
                <button key={c.id} className={cls} onClick={() => handleCharAnswer(c)} disabled={answered}>
                  <span className="choice-fidel-char" dir={script.dir}>{c.char}</span>
                  {answered && <span className="choice-fidel-rom">{c.romanization}</span>}
                </button>
              );
            })}
          </div>
          {answered && (
            <div className={`feedback-box ${wasCorrect ? 'feedback-correct' : 'feedback-wrong'}`}>
              {wasCorrect
                ? <><CheckCircle2 size={17} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /> Correct! "{q.char.romanization}" = <bdi dir={script.dir}>{q.char.char}</bdi></>
                : <><XCircle size={17} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /> Not quite. "{q.char.romanization}" = <bdi dir={script.dir}>{q.char.char}</bdi></>
              }
              {q.char.note && <p className="feedback-note">{q.char.note}</p>}
            </div>
          )}
        </>
      )}

      {answered && (
        <div className="quiz-next-bar">
          <button className="btn btn-primary btn-next" onClick={handleNext}>
            {isLastQuestion ? <><Grid3x3 size={16} strokeWidth={2.25} /> See Results</> : 'Next →'}
          </button>
        </div>
      )}
    </div>
  );
}
