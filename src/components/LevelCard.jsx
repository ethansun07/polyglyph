import { Lock, Target, BookOpen, HelpCircle, Eye } from 'lucide-react';
import { getLevelProgress, isLevelUnlocked, isLevelLettersMastered, getVowelLessonGate } from '../utils/progress.js';
import { getScript, DEFAULT_LANGUAGE } from '../data/scripts.js';

// Only ever rendered from Dashboard.
export default function LevelCard({ levelNum, progress, onAction, showStartHint = false, language = DEFAULT_LANGUAGE }) {
  const script = getScript(language);
  const unlocked = isLevelUnlocked(progress, levelNum, language);
  const { total, mastered, seen, pct } = getLevelProgress(progress, levelNum, language);
  const includeExtended = progress?.settings?.extendedChars || false;
  const rows = script.getLevelRows(levelNum, includeExtended);
  const coreRows = script.getLevelRows(levelNum, false);
  const extRows = includeExtended ? rows.filter(r => r.archaic || r.labiovelar || r.extended) : [];
  const extCharCount = extRows.reduce((sum, r) => sum + r.forms.length, 0);
  const pctDisplay = Math.round(pct * 100);

  return (
    <div className={`level-card ${unlocked ? 'level-unlocked' : 'level-locked'}`}>
      <div className="level-card-header">
        <div className="level-badge">
          {unlocked ? `Level ${levelNum}` : <><Lock size={15} strokeWidth={2.25} /> Level {levelNum}</>}
        </div>
        <div className="level-row-samples">
          {/* Every row in the level (at most 7), so none looks missing */}
          {rows.map(r => (
            <span key={r.id} className="level-sample-char" dir={script.dir}>{r.baseName}</span>
          ))}
        </div>
      </div>

      <div className="level-card-body">
        <div className="level-meta">
          {coreRows.length} rows · {total} characters{extCharCount > 0 ? ` + ${extCharCount} extended` : ''}
        </div>

        <div className="progress-bar-wrap">
          <div className="progress-bar">
            <div
              className="progress-bar-fill"
              style={{ width: `${pctDisplay}%` }}
            />
          </div>
          <span className="progress-label">
            {mastered}/{total} mastered
          </span>
        </div>

        {!unlocked && (() => {
          // Letters done but the vowel lesson in between isn't passed yet
          const gate = getVowelLessonGate(levelNum, language);
          if (gate && isLevelLettersMastered(progress, levelNum - 1, language)) {
            return <p className="locked-hint">Pass {gate.title} to unlock.</p>;
          }
          const needed = Math.ceil(getLevelProgress(progress, levelNum - 1, language).total * 0.85);
          return (
            <p className="locked-hint">
              {gate
                ? `Master ${needed} chars in Level ${levelNum - 1}, then pass ${gate.title}, to unlock.`
                : `Master ${needed} chars in Level ${levelNum - 1} to unlock.`}
            </p>
          );
        })()}
      </div>

      {unlocked && onAction && showStartHint && (
        <p className="start-here-hint">New here? Start with the <b>Lesson</b>. It explains how the letters work first.</p>
      )}
      {unlocked && onAction && (
        <div className="level-card-actions">
          <button className="btn btn-lesson" onClick={() => onAction('lesson', levelNum)}>
            <Target size={16} strokeWidth={2.25} /> Lesson
          </button>
          <button className="btn btn-primary" onClick={() => onAction('learn', levelNum)}>
            <BookOpen size={16} strokeWidth={2.25} /> Learn
          </button>
          <button className="btn btn-secondary" onClick={() => onAction('quiz', levelNum)}>
            <HelpCircle size={16} strokeWidth={2.25} /> Quiz
          </button>
          {script.LEVEL_WORDS?.[levelNum] && (
            <button className="btn btn-read" onClick={() => onAction('read', levelNum)}>
              <Eye size={16} strokeWidth={2.25} /> Read
            </button>
          )}
        </div>
      )}
    </div>
  );
}
