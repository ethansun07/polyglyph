import { Flame, Star, Eye, Target, PenLine, BookOpen, Layers, Lock } from 'lucide-react';
import { getTotalStats, getHighestUnlockedLevel, isLevelUnlocked, isLevelLettersMastered, getVowelLessonResult } from '../utils/progress.js';
import { getScript, DEFAULT_LANGUAGE } from '../data/scripts.js';
import LevelCard from './LevelCard.jsx';
import { SITE_NAME, SITE_TAGLINE } from '../config/site.js';
import { Fragment } from 'react';

// Between-level mini-lesson card (Arabic short vowels, see VOWEL_LESSONS in
// arabic.js). Opens once the level before it is mastered, and must be passed
// to unlock the level after it (see getVowelLessonResult in progress.js).
function VowelLessonCard({ lesson, script, progress, language, onStart }) {
  const unlocked = isLevelLettersMastered(progress, lesson.afterLevel, language)
    || isLevelUnlocked(progress, lesson.afterLevel + 1, language);
  const { right, total, needed, passed } = getVowelLessonResult(progress, lesson, language);
  const pct = Math.round((Math.min(right, needed) / needed) * 100);
  // [Arabic, reading] pairs, labelled so the preview explains itself
  const samples = lesson.samples || script.SHORT_VOWELS.map(v => {
    const row = script.getRowById(lesson.letterRowIds[0]);
    return [row.baseName + v.mark, row.forms[0].romanization + v.sound];
  });
  const unit = lesson.unit || 'syllables';

  return (
    <div className={`level-card vowel-lesson-card ${unlocked ? 'level-unlocked' : 'level-locked'}`}>
      <div className="level-card-header">
        <div className="level-badge">
          {unlocked ? lesson.title : <><Lock size={15} strokeWidth={2.25} /> {lesson.title}</>}
        </div>
        <div className="level-row-samples">
          {samples.map(([c, rom]) => (
            <span key={c} className="lesson-sample">
              <span className="level-sample-char" dir={script.dir}>{c}</span>
              <span className="lesson-sample-rom">{rom}</span>
            </span>
          ))}
        </div>
      </div>
      <div className="level-meta">{lesson.subtitle} · {total} {unit}</div>
      <div className="progress-bar-wrap">
        <div className="progress-bar"><div className="progress-bar-fill" style={{ width: `${pct}%` }} /></div>
        <span className="progress-label">{passed ? 'Passed ✓' : `${right}/${needed} to pass`}</span>
      </div>
      {/* Learners already past the next level (e.g. from before this lesson
          existed) aren't blocked by it, so it's just recommended for them */}
      {unlocked && !passed && (isLevelUnlocked(progress, lesson.afterLevel + 1, language)
        ? <p className="start-here-hint">Recommended: it explains marks you'll keep seeing in words and phrases.</p>
        : <p className="start-here-hint">Pass this to unlock Level {lesson.afterLevel + 1}: get {needed} of the {total} {unit} right.</p>
      )}
      {unlocked ? (
        <div className="level-card-actions">
          <button className="btn btn-lesson" onClick={onStart}>
            <Target size={16} strokeWidth={2.25} /> Start lesson
          </button>
        </div>
      ) : (
        <p className="locked-hint">Opens once you've mastered Level {lesson.afterLevel}.</p>
      )}
    </div>
  );
}

// A row counts as "extended" under whichever flag its own script data uses
// (fidel.js's archaic/labiovelar rows, arabic.js's single `extended` flag) —
// normalized here so the footer count works for any script without needing
// scripts.js to unify the flag name itself.
function isExtendedRow(row) {
  return !!(row.archaic || row.labiovelar || row.extended);
}

export default function Dashboard({ progress, onNavigate, onLevelAction, language = DEFAULT_LANGUAGE }) {
  const script = getScript(language);
  const stats = getTotalStats(progress, language);
  const highestUnlocked = getHighestUnlockedLevel(progress, language);
  const streak = progress.streak?.count || 0;

  const accuracyPct = Math.round(stats.accuracy * 100);
  // Nothing seen yet in this script = brand-new learner. Point them at the
  // Lesson (which opens with the "how the forms work" intro) rather than
  // Learn, which sounds like the starting point but is passive reference.
  const isNewLearner = stats.seen === 0;

  const coreCharCount = script.ROWS.filter(r => !isExtendedRow(r))
    .reduce((sum, r) => sum + r.forms.length, 0);
  const extCharCount = script.ROWS.filter(isExtendedRow)
    .reduce((sum, r) => sum + r.forms.length, 0);

  return (
    <div className="page dashboard-page">
      <div className="dashboard-hero">
        <h1 className="hero-title">{SITE_NAME}</h1>
        <p className="hero-sub">{SITE_TAGLINE}</p>
        <div className="hero-flag-stripe">
          <span /><span /><span />
        </div>
      </div>

      {/* Stats row */}
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon"><Flame size={22} strokeWidth={2.25} /></span>
          <span className="stat-value">{streak}</span>
          <span className="stat-label">Day streak</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><Star size={22} strokeWidth={2.25} /></span>
          <span className="stat-value">{stats.mastered}</span>
          <span className="stat-label">Mastered</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><Eye size={22} strokeWidth={2.25} /></span>
          <span className="stat-value">{stats.seen}</span>
          <span className="stat-label">Seen</span>
        </div>
        <div className="stat-card">
          <span className="stat-icon"><Target size={22} strokeWidth={2.25} /></span>
          <span className="stat-value">{stats.seen > 0 ? `${accuracyPct}%` : '—'}</span>
          <span className="stat-label">Accuracy</span>
        </div>
      </div>

      {/* Quick-start buttons */}
      <div className="quickstart">
        <h2 className="section-title">Quick Start</h2>
        <div className="quickstart-btns">
          <button className="btn btn-xl btn-eth-green" onClick={() => onLevelAction('lesson', highestUnlocked)}>
            {isNewLearner && <span className="start-here-tag">Start here</span>}
            <span className="btn-xl-label"><Target size={20} strokeWidth={2.25} /> Lesson</span>
            <span className="btn-sub">Level {highestUnlocked}</span>
          </button>
          <button className="btn btn-xl btn-eth-yellow" onClick={() => onNavigate('write', 'quiz')}>
            <span className="btn-xl-label"><PenLine size={20} strokeWidth={2.25} /> Writing Quiz</span>
            <span className="btn-sub">Write from memory</span>
          </button>
          {script.LEVEL_WORDS && (
            <button className="btn btn-xl btn-eth-red" onClick={() => onNavigate('wordread', 'all')}>
              <span className="btn-xl-label"><BookOpen size={20} strokeWidth={2.25} /> Read Practice</span>
              <span className="btn-sub">Word drill, all levels</span>
            </button>
          )}
          {script.hasPhrases && (
            <button className="btn btn-xl btn-eth-blue" onClick={() => onNavigate('phrases', 'flashcard')}>
              <span className="btn-xl-label"><Layers size={20} strokeWidth={2.25} /> Flashcards</span>
              <span className="btn-sub">Practice common phrases</span>
            </button>
          )}
        </div>
      </div>

      {/* Level cards */}
      <h2 className="section-title">Levels</h2>
      <div className="level-cards-list">
        {script.LEVELS.map(lvl => (
          <Fragment key={lvl.level}>
            <LevelCard
              levelNum={lvl.level}
              showStartHint={isNewLearner && lvl.level === 1}
              progress={progress}
              onAction={onLevelAction}
              language={language}
            />
            {(script.VOWEL_LESSONS || []).filter(l => l.afterLevel === lvl.level).map(lesson => (
              <VowelLessonCard
                key={lesson.id}
                lesson={lesson}
                script={script}
                progress={progress}
                language={language}
                onStart={() => onLevelAction('vowels', lesson.id)}
              />
            ))}
          </Fragment>
        ))}
      </div>

      <div className="dashboard-footer">
        <p>{coreCharCount} core + {extCharCount} extended characters in {script.label} · {script.LEVELS.length} levels</p>
      </div>
    </div>
  );
}
