import { useState, useRef, useEffect } from 'react';
import { Volume2, Check, CheckCircle2, XCircle, PartyPopper } from 'lucide-react';
import { getScript } from '../data/scripts.js';
import { recordAnswer, getVowelLessonResult } from '../utils/progress.js';
import { shuffle } from '../utils/quiz.js';
import { playCharAudio } from '../utils/audio.js';
import { useEnterKey } from '../utils/useEnterKey.js';
import { useChoiceKeys } from '../utils/useChoiceKeys.js';

// Between-level mini-lessons for Arabic (see VOWEL_LESSONS in arabic.js):
// teach cards → quiz → done. Short vowels has its own teach step (one card per
// vowel, then short vs long); the later lessons describe their cards as data
// (CardsTeachStep). Quiz choices are always readings of the same letter or
// word (ba/bu/bi/baa, Hammaam/Hamaam), so they test the marks, not the letters.

// Every syllable once per run (12), so a single good run can pass the lesson
// (getVowelLessonResult: 9 of 12 right) without leaving any syllable untested.


function TeachStep({ lesson, script, syllables, settings, onStart }) {
  const vowels = script.SHORT_VOWELS;
  const cards = [...vowels.map(v => ({ kind: 'vowel', vowel: v })), { kind: 'long' }];
  const [idx, setIdx] = useState(0);
  const card = cards[idx];
  const isLast = idx === cards.length - 1;

  const play = s => playCharAudio(s, settings ?? { audioEnabled: true });
  const sylFor = (rowId, vowelId) => syllables.find(s => s.letterRowId === rowId && s.vowelId === vowelId);
  const firstRow = lesson.letterRowIds[0];

  // Auto-play the headline example whenever the card changes
  useEffect(() => {
    const s = card.kind === 'vowel' ? sylFor(firstRow, card.vowel.id) : sylFor(firstRow, 'aa');
    if (s) play(s);
  }, [idx]); // eslint-disable-line

  function next() { isLast ? onStart() : setIdx(i => i + 1); }
  useEnterKey(true, next);

  return (
    <div className="lesson-teach">
      <div className="lesson-teach-header">
        <span className="lesson-teach-level">{lesson.title} · {idx + 1}/{cards.length}</span>
      </div>

      {card.kind === 'vowel' ? (
        <div className="lesson-teach-card">
          <div className="lesson-teach-char" dir="rtl">{sylFor(firstRow, card.vowel.id).char}</div>
          <div className="lesson-teach-rom">{sylFor(firstRow, card.vowel.id).romanization}</div>
          <div className="vowel-teach-name">{card.vowel.name}</div>
          <p className="vowel-teach-desc">
            {card.vowel.name} is {card.vowel.where}. It adds {card.vowel.hint}.
          </p>
          <div className="vowel-example-row">
            {lesson.letterRowIds.map(rowId => {
              const s = sylFor(rowId, card.vowel.id);
              return (
                <button key={s.id} className="vowel-example-btn" onClick={() => play(s)}>
                  <span className="vowel-example-char" dir="rtl">{s.char}</span>
                  <span className="vowel-example-rom">{s.romanization}</span>
                </button>
              );
            })}
          </div>
          {idx === 0 && (
            <p className="vowel-teach-note">
              Most printed Arabic leaves these marks out, and fluent readers fill the vowels in from memory.
              Beginner books, the Qur'an and this app's words and phrases show them.
            </p>
          )}
        </div>
      ) : (
        <div className="lesson-teach-card">
          <div className="vowel-teach-name">Short vs long</div>
          <div className="vowel-compare">
            {['a', 'aa'].map(v => {
              const s = sylFor(firstRow, v);
              return (
                <button key={v} className="vowel-example-btn vowel-example-big" onClick={() => play(s)}>
                  <span className="vowel-example-char" dir="rtl">{s.char}</span>
                  <span className="vowel-example-rom">{s.romanization}</span>
                </button>
              );
            })}
          </div>
          <p className="vowel-teach-desc">
            <b>Short a</b> (just a fatha) is quick, like the "u" in "but".{' '}
            <b>Long aa</b> (fatha + alif) is held about twice as long, like the "a" in "father".
            Tap both to hear the difference. It can change which word you're saying, so it's worth getting right.
          </p>
          <p className="vowel-teach-note">
            The long vowels oo and ee work the same way with و and ي, which you'll meet in Level 2.
          </p>
          <div className="vowel-example-row">
            {lesson.letterRowIds.map(rowId => {
              const s = sylFor(rowId, 'aa');
              return (
                <button key={s.id} className="vowel-example-btn" onClick={() => play(s)}>
                  <span className="vowel-example-char" dir="rtl">{s.char}</span>
                  <span className="vowel-example-rom">{s.romanization}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="lesson-teach-actions">
        <button className="btn btn-secondary" onClick={() => setIdx(i => i - 1)} disabled={idx === 0}>← Back</button>
        <button className="btn btn-primary" onClick={next}>{isLast ? 'Start Practice →' : 'Next →'}</button>
      </div>
      {/* For learners who already know the marks: skips the teaching, not the
          practice quiz, which still has to be passed to unlock the next level */}
      {!isLast && <button className="lesson-skip-intro-link" onClick={onStart}>Skip to practice</button>}
    </div>
  );
}

// A tappable example: the Arabic, its reading, and (optionally) its meaning
function ExampleButton({ item, onPlay, big = false }) {
  return (
    <button className={`vowel-example-btn ${big ? 'vowel-example-big' : ''}`} onClick={() => onPlay(item)}>
      <span className="vowel-example-char" dir="rtl">{item.char}</span>
      <span className="vowel-example-rom">{item.romanization}</span>
      {item.meaning && <span className="vowel-example-meaning">{item.meaning}</span>}
    </button>
  );
}

function CardsTeachStep({ lesson, settings, onStart }) {
  const cards = lesson.cards;
  const [idx, setIdx] = useState(0);
  const card = cards[idx];
  const isLast = idx === cards.length - 1;
  const play = s => playCharAudio(s, settings ?? { audioEnabled: true });

  useEffect(() => {
    const first = card.compare?.[0] || card.examples?.[0];
    if (first) play(first);
  }, [idx]); // eslint-disable-line

  function next() { isLast ? onStart() : setIdx(i => i + 1); }
  useEnterKey(true, next);

  return (
    <div className="lesson-teach">
      <div className="lesson-teach-header">
        <span className="lesson-teach-level">{lesson.title} · {idx + 1}/{cards.length}</span>
      </div>
      <div className="lesson-teach-card">
        {card.mark && <div className="lesson-teach-char" dir="rtl">{'\u25CC' + card.mark}</div>}
        <div className="vowel-teach-name">{card.title}</div>
        {card.compare && (
          <div className="vowel-compare">
            {card.compare.map(item => <ExampleButton key={item.id} item={item} onPlay={play} big />)}
          </div>
        )}
        <p className="vowel-teach-desc">{card.text}</p>
        {card.letters && <div className="vowel-teach-letters" dir="rtl">{card.letters}</div>}
        {card.examples?.length > 0 && (
          <div className="vowel-example-row">
            {card.examples.map(item => <ExampleButton key={item.id} item={item} onPlay={play} />)}
          </div>
        )}
        {card.note && <p className="vowel-teach-note">{card.note}</p>}
      </div>
      <div className="lesson-teach-actions">
        <button className="btn btn-secondary" onClick={() => setIdx(i => i - 1)} disabled={idx === 0}>← Back</button>
        <button className="btn btn-primary" onClick={next}>{isLast ? 'Start Practice →' : 'Next →'}</button>
      </div>
      {!isLast && <button className="lesson-skip-intro-link" onClick={onStart}>Skip to practice</button>}
    </div>
  );
}

function buildQuestions(syllables) {
  return shuffle([...syllables]).map(target => ({
    target,
    choices: shuffle(target.choices
      ? [...target.choices]
      : syllables.filter(s => s.letterRowId === target.letterRowId).map(s => s.romanization)),
  }));
}

function QuizStep({ syllables, title, progress, onProgressUpdate, onComplete }) {
  const [questions] = useState(() => buildQuestions(syllables));
  const [count, setCount]   = useState(0);
  const [chosen, setChosen] = useState(null);
  const [score, setScore]   = useState(0);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const q = questions[count];
  const answered  = chosen !== null;
  const isCorrect = answered && chosen === q.target.romanization;

  function handleAnswer(choice) {
    if (answered) return;
    setChosen(choice);
    const correct = choice === q.target.romanization;
    if (correct) { setScore(s => s + 1); playCharAudio(q.target, progressRef.current.settings); }
    onProgressUpdate(recordAnswer(progressRef.current, q.target.id, correct, 'arabic'));
  }

  function handleNext() {
    if (count + 1 >= questions.length) { onComplete(score, questions.length); return; }
    setCount(c => c + 1);
    setChosen(null);
  }

  useEnterKey(answered, handleNext);
  useChoiceKeys(!answered, q.choices.length, i => handleAnswer(q.choices[i]));

  return (
    <div className="lesson-step">
      <div className="page-title-row">
        <h2 className="page-title">{title}</h2>
      </div>
      <div className="score-bar">
        <span className="score-correct">{score} <Check size={14} strokeWidth={2.5} style={{ verticalAlign: 'middle' }} /></span>
        <span className="score-total">/ {count + (answered ? 1 : 0)}</span>
        <span className="session-progress-pill">{count + (answered ? 1 : 0)}/{questions.length}</span>
      </div>

      <div className={`quiz-card ${answered ? (isCorrect ? 'quiz-correct' : 'quiz-wrong') : ''}`}>
        <p className="quiz-prompt">How do you say this?</p>
        <div className={`quiz-char ${q.target.char.length > 3 ? 'quiz-char-word' : ''}`} dir="rtl">{q.target.char}</div>
        {answered && q.target.meaning && <div className="quiz-meaning">{q.target.meaning}</div>}
        {answered && (
          <button className="quiz-audio-btn" onClick={() => playCharAudio(q.target, progressRef.current.settings)}>
            <Volume2 size={20} strokeWidth={2.25} />
          </button>
        )}
      </div>

      <div className="choice-grid">
        {q.choices.map(c => {
          let cls = 'choice-btn';
          if (answered) {
            if (c === q.target.romanization) cls += ' choice-correct';
            else if (c === chosen)           cls += ' choice-wrong';
            else                             cls += ' choice-dim';
          }
          return <button key={c} className={cls} onClick={() => handleAnswer(c)} disabled={answered}>{c}</button>;
        })}
      </div>

      {answered && (
        <div className={`feedback-box ${isCorrect ? 'feedback-correct' : 'feedback-wrong'}`}>
          {isCorrect
            ? <><CheckCircle2 size={17} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /> <span dir="rtl">{q.target.char}</span> = {q.target.romanization}</>
            : <><XCircle size={17} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /> <span dir="rtl">{q.target.char}</span> = {q.target.romanization} (you chose "{chosen}")</>}
        </div>
      )}
      {answered && (
        <div className="quiz-next-bar">
          <button className="btn btn-primary btn-next" onClick={handleNext}>
            {count + 1 >= questions.length ? 'Finish →' : 'Next →'}
          </button>
        </div>
      )}
    </div>
  );
}

export default function VowelLesson({ lessonId, progress, onProgressUpdate, onDone }) {
  const script = getScript('arabic');
  const lesson = script.VOWEL_LESSONS.find(l => l.id === lessonId) || script.VOWEL_LESSONS[0];
  const [syllables] = useState(() => script.getVowelLessonSyllables(lesson));
  const [phase, setPhase]   = useState('teach');
  const [result, setResult] = useState(null);

  return (
    <div className="page lang-arabic">
      {phase === 'teach' && (lesson.cards
        ? <CardsTeachStep lesson={lesson} settings={progress.settings} onStart={() => setPhase('quiz')} />
        : <TeachStep lesson={lesson} script={script} syllables={syllables} settings={progress.settings} onStart={() => setPhase('quiz')} />
      )}
      {phase === 'quiz' && (
        <QuizStep
          syllables={syllables}
          title={lesson.quizTitle || 'Read the vowel'}
          progress={progress}
          onProgressUpdate={onProgressUpdate}
          onComplete={(score, total) => { setResult({ score, total }); setPhase('done'); }}
        />
      )}
      {phase === 'done' && (
        <div className="lesson-done">
          <div className="lesson-done-icon"><PartyPopper size={44} strokeWidth={1.75} /></div>
          <div className="lesson-done-title">{lesson.title}: done!</div>
          <div className="lesson-done-score">
            {result.score}/{result.total} correct ({Math.round((result.score / result.total) * 100)}%)
          </div>
          {(() => {
            // Pass status comes from every answer recorded so far (this run and
            // earlier ones), the same rule that unlocks the next level.
            const r = getVowelLessonResult(progress, lesson, 'arabic');
            return r.passed
              ? <p className="vowel-pass vowel-pass-yes">Passed! Level {lesson.afterLevel + 1} is unlocked.</p>
              : <p className="vowel-pass">{r.right} of {r.total} {lesson.unit || 'syllables'} right so far. Get {r.needed} to unlock Level {lesson.afterLevel + 1}.</p>;
          })()}
          <button className="btn btn-secondary" onClick={() => { setResult(null); setPhase('quiz'); }}>Practice again</button>
          <button className="btn btn-primary btn-xl" onClick={onDone}>Back to home</button>
        </div>
      )}
    </div>
  );
}
