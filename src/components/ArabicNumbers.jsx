import { useTrackActivity } from '../utils/activity.js';
import { useState, useEffect, useRef } from 'react';
import { Star, Check, CheckCircle2, XCircle } from 'lucide-react';
import { ARABIC_DIGITS, ARABIC_TENS, ARABIC_BIG, toArabicDigits, digitKey } from '../data/arabicNumbers.js';
import { playWordAudio } from '../utils/audio.js';
import { shuffle } from '../utils/quiz.js';
import { useEnterKey } from '../utils/useEnterKey.js';
import { useChoiceKeys } from '../utils/useChoiceKeys.js';
import {
  loadNumberProgress, saveNumberProgress, resetNumberProgress,
  recordNumberAnswer, isNumberMastered, getNumberNet, getNumberState, getNumberWeight,
} from '../utils/numberProgress.js';
import { auth, onAuthChange, loadNumberProgressFromCloud, saveNumberProgressToCloud } from '../utils/firebase.js';

// Numbers tab for Arabic (the Amharic one is EthiopicNumbers.jsx). Arabic
// digits are positional like 0-9, so there's no "combos" system to learn:
// Learn shows the ten digits and the number words, Quiz reads numbers both
// ways. Each digit in a question counts toward that digit's mastery (keys
// ar-0 … ar-9 in number progress, apart from the Ethiopic keys).

const SESSION_SIZE = 20;
// Digits that look alike, used as tempting wrong answers
const LOOKALIKES = { 2: [3], 3: [2], 4: [6], 6: [4], 7: [8], 8: [7], 0: [5], 5: [0], 1: [9], 9: [1] };

const speak = (item, settings) => playWordAudio({ id: `num_ar_${item.value}`, text: item.word, language: 'arabic' }, settings);

function LearnArabicNumbers({ progress, settings }) {
  return (
    <div className="num-learn">
      <div className="tip-box num-ar-note">
        <p>
          Most of the Arab world writes these digits:{' '}
          {/* One box per digit: as a single spaced-out line, the Unicode
              bidi rules treat the spaces between Arabic digits as
              right-to-left and the list displays reversed */}
          <span className="num-ar-row">{ARABIC_DIGITS.map(d => <span key={d.value}>{d.symbol}</span>)}</span>.
          They work exactly like 0–9, and <b>numbers are written left to right</b>, even inside right-to-left
          Arabic text: <span dir="ltr" className="num-ar-inline">٢٥</span> is 25, not 52. In Morocco, Algeria and Tunisia people
          mostly use 0–9.
        </p>
      </div>

      <div className="num-section">
        <h3 className="num-section-title">0 – 9</h3>
        <div className="num-grid">
          {ARABIC_DIGITS.map(d => {
            const key = digitKey(d.value);
            const mastered = isNumberMastered(progress, key);
            const seen = getNumberState(progress, key).seen > 0;
            return (
              <button key={d.value} className={`num-card ${mastered ? 'num-card-mastered' : seen ? 'num-card-seen' : ''}`}
                onClick={() => speak(d, settings)} title={`Hear ${d.value}`}>
                <span className="num-symbol">{d.symbol}</span>
                <span className="num-value">{d.value}</span>
                <span className="num-amharic" dir="rtl">{d.word}</span>
                <span className="num-name">{d.rom}</span>
                {mastered
                  ? <span className="num-star"><Star size={14} strokeWidth={2.25} fill="currentColor" /></span>
                  : seen && <div className="num-card-bar"><div className="num-card-bar-fill" style={{ width: `${Math.min(getNumberNet(progress, key) / 5 * 100, 100)}%` }} /></div>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="num-section">
        <h3 className="num-section-title">10 – 90</h3>
        <div className="num-grid">
          {ARABIC_TENS.map(t => (
            <button key={t.value} className="num-card" onClick={() => speak(t, settings)} title={`Hear ${t.value}`}>
              <span className="num-symbol">{toArabicDigits(t.value)}</span>
              <span className="num-value">{t.value}</span>
              <span className="num-amharic" dir="rtl">{t.word}</span>
              <span className="num-name">{t.rom}</span>
            </button>
          ))}
        </div>
        <p className="num-learn-note">
          These are the dictionary forms. In everyday speech the tens usually end in -een instead: عِشْرِين (3ishreen).
        </p>
      </div>

      <div className="num-section">
        <h3 className="num-section-title">100 and 1,000</h3>
        <div className="num-grid">
          {ARABIC_BIG.map(t => (
            <button key={t.value} className="num-card" onClick={() => speak(t, settings)} title={`Hear ${t.value}`}>
              <span className="num-symbol">{toArabicDigits(t.value)}</span>
              <span className="num-value">{t.value.toLocaleString()}</span>
              <span className="num-amharic" dir="rtl">{t.word}</span>
              <span className="num-name">{t.rom}</span>
            </button>
          ))}
        </div>
        <p className="num-learn-note">
          Bigger numbers are just digits in a row, the same as 0–9: <span dir="ltr" className="num-ar-inline">١٩٨٤</span> = 1984, <span dir="ltr" className="num-ar-inline">٢٠٢٦</span> = 2026.
        </p>
      </div>
    </div>
  );
}

/** A number for one question, built around `target` (a digit to practise). */
function makeQuestion(target) {
  const len = [1, 2, 2, 3, 3, 4][Math.floor(Math.random() * 6)];
  const digits = Array.from({ length: len }, () => Math.floor(Math.random() * 10));
  digits[Math.floor(Math.random() * len)] = target;
  if (len > 1 && digits[0] === 0) digits[0] = 1 + Math.floor(Math.random() * 9);   // no leading zero
  const value = Number(digits.join(''));
  const reverse = Math.random() < 0.5;   // false: read ٤٧ → 47; true: 47 → pick ٤٧

  // Wrong answers: the digits reversed (tests left-to-right), a look-alike
  // swapped in, then any nearby number
  const wrong = new Set();
  const reversed = Number([...String(value)].reverse().join(''));
  if (reversed !== value && String(reversed).length === String(value).length) wrong.add(reversed);
  for (const [i, ch] of [...String(value)].entries()) {
    for (const alt of LOOKALIKES[ch] || []) {
      const s = [...String(value)]; s[i] = String(alt);
      if (s[0] !== '0' || s.length === 1) wrong.add(Number(s.join('')));
    }
  }
  wrong.delete(value);
  let tries = 0;
  while (wrong.size < 3 && tries++ < 50) {
    const n = Math.max(0, value + Math.floor(Math.random() * 21) - 10);
    if (n !== value) wrong.add(n);
  }
  const choices = shuffle([value, ...shuffle([...wrong]).slice(0, 3)]);
  return { value, reverse, choices, digits: [...new Set([...String(value)].map(Number))] };
}

function ArabicNumberQuiz({ progress, onProgressUpdate }) {
  const pickTarget = prog => {
    const weights = ARABIC_DIGITS.map(d => getNumberWeight(prog, digitKey(d.value)));
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r <= 0) return ARABIC_DIGITS[i].value; }
    return 9;
  };
  const [q, setQ]           = useState(() => makeQuestion(pickTarget(progress)));
  const [chosen, setChosen] = useState(null);
  const [count, setCount]   = useState(0);
  const [score, setScore]   = useState(0);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const answered = chosen !== null;
  const correct = answered && chosen === q.value;
  const done = count >= SESSION_SIZE;

  function answer(c) {
    if (answered) return;
    setChosen(c);
    const ok = c === q.value;
    if (ok) setScore(s => s + 1);
    // every digit in the number gets credit (or a miss)
    let updated = progressRef.current;
    for (const d of q.digits) updated = recordNumberAnswer(updated, digitKey(d), ok);
    onProgressUpdate(updated);
  }

  function next() {
    setCount(c => c + 1);
    setQ(makeQuestion(pickTarget(progressRef.current)));
    setChosen(null);
  }

  useEnterKey(answered && !done, next);
  useChoiceKeys(!answered && !done, q.choices.length, i => answer(q.choices[i]));

  if (done) {
    return (
      <div className="session-summary-box">
        <div className="ss-score">{score}/{SESSION_SIZE}</div>
        <div className="ss-label">correct this session</div>
        <button className="btn btn-primary" onClick={() => { setCount(0); setScore(0); setChosen(null); setQ(makeQuestion(pickTarget(progressRef.current))); }}>Again →</button>
      </div>
    );
  }

  const show = v => (q.reverse ? toArabicDigits(v) : String(v));
  return (
    <div className="lesson-step">
      <div className="score-bar">
        <span className="score-correct">{score} <Check size={14} strokeWidth={2.5} style={{ verticalAlign: 'middle' }} /></span>
        <span className="score-total">/ {count + (answered ? 1 : 0)}</span>
        <span className="session-progress-pill">{count + (answered ? 1 : 0)}/{SESSION_SIZE}</span>
      </div>
      <div className={`quiz-card ${answered ? (correct ? 'quiz-correct' : 'quiz-wrong') : ''}`}>
        <p className="quiz-prompt">{q.reverse ? 'Which is this number in Arabic digits?' : 'What number is this?'}</p>
        <div className={`quiz-char ${q.reverse ? 'num-ar-prompt-latin' : 'num-ar-prompt'}`}>{q.reverse ? q.value : toArabicDigits(q.value)}</div>
      </div>
      <div className="choice-grid">
        {q.choices.map(c => {
          let cls = 'choice-btn' + (q.reverse ? ' num-ar-choice' : '');
          if (answered) cls += c === q.value ? ' choice-correct' : c === chosen ? ' choice-wrong' : ' choice-dim';
          return <button key={c} className={cls} onClick={() => answer(c)} disabled={answered}>{show(c)}</button>;
        })}
      </div>
      {answered && (
        <div className={`feedback-box ${correct ? 'feedback-correct' : 'feedback-wrong'}`}>
          {correct ? <CheckCircle2 size={17} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /> : <XCircle size={17} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} />}{' '}
          <span dir="ltr" className="num-ar-inline">{toArabicDigits(q.value)}</span> = {q.value}
          {!correct && String(q.value).length > 1 && <> · read the digits left to right, like 0–9</>}
        </div>
      )}
      {answered && (
        <div className="quiz-next-bar">
          <button className="btn btn-primary btn-next" onClick={next}>{count + 1 >= SESSION_SIZE ? 'See results →' : 'Next →'}</button>
        </div>
      )}
    </div>
  );
}

export default function ArabicNumbers({ settings }) {
  const [tab, setTab] = useState('learn');
  useTrackActivity(`numbers:${tab}`, 'arabic');
  const [numberProgress, setNumberProgress] = useState(() => loadNumberProgress());
  const prevUid = useRef(null);

  // Same identity-sync pattern as EthiopicNumbers: cloud wins, reset on account switch
  useEffect(() => onAuthChange(firebaseUser => {
    if (!firebaseUser) return;
    if (prevUid.current && prevUid.current !== firebaseUser.uid) { resetNumberProgress(); setNumberProgress({}); }
    prevUid.current = firebaseUser.uid;
    loadNumberProgressFromCloud().then(data => {
      if (auth.currentUser?.uid !== firebaseUser.uid) return;
      setNumberProgress(data || {});
      saveNumberProgress(data || {});
    }).catch(() => {});
  }), []);

  function handleProgressUpdate(p) {
    setNumberProgress(p);
    saveNumberProgress(p);
    saveNumberProgressToCloud(p).catch(() => {});
  }

  const mastered = ARABIC_DIGITS.filter(d => isNumberMastered(numberProgress, digitKey(d.value))).length;

  return (
    <div className="page lang-arabic">
      <h2 className="page-title"><span className="page-title-icon page-title-glyph">١</span> Arabic Numbers</h2>
      <p className="page-sub">{mastered}/{ARABIC_DIGITS.length} digits mastered</p>
      <div className="writing-mode-tabs">
        <button className={`writing-mode-tab ${tab === 'learn' ? 'active' : ''}`} onClick={() => setTab('learn')}>Learn</button>
        <button className={`writing-mode-tab ${tab === 'quiz' ? 'active' : ''}`} onClick={() => setTab('quiz')}>Quiz</button>
      </div>
      {tab === 'learn' && <LearnArabicNumbers progress={numberProgress} settings={settings} />}
      {tab === 'quiz' && <ArabicNumberQuiz progress={numberProgress} onProgressUpdate={handleProgressUpdate} />}
    </div>
  );
}
