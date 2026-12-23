import LigatureNote from './LigatureNote.jsx';
import { useState } from 'react';
import { BookOpen, Info, Target, Star, Volume2 } from 'lucide-react';
import { getScript, DEFAULT_LANGUAGE } from '../data/scripts.js';
import { loadDialect, dialectEntry } from '../utils/dialect.js';
import { isLevelUnlocked, getCharState, isCharMastered, getTotalStats } from '../utils/progress.js';
import { playCharAudio } from '../utils/audio.js';
import { useSwipe } from '../utils/useSwipe.js';
import RowDrill from './RowDrill.jsx';

export default function LearnMode({ progress, onProgressUpdate, initialLevel, language = DEFAULT_LANGUAGE }) {
  const script = getScript(language);
  const dialect = loadDialect();
  const unlockedLevels = script.LEVELS.filter(l => isLevelUnlocked(progress, l.level, language));
  const defaultLevel = initialLevel || unlockedLevels[unlockedLevels.length - 1]?.level || 1;

  const [selectedLevel, setSelectedLevel] = useState(defaultLevel);
  const [rowIndex, setRowIndex] = useState(0);
  const [drillRow, setDrillRow] = useState(null);

  const includeExtended = progress?.settings?.extendedChars || false;
  const rows = script.getLevelRows(selectedLevel, includeExtended);
  const currentRow = rows[rowIndex] || rows[0];
  const chars = currentRow
    ? currentRow.forms.map(f => {
        const meta = script.FORM_META.find(v => v.order === f.order);
        return {
          id: `${currentRow.id}_${f.order}`,
          char: f.char,
          romanization: f.romanization,
          order: f.order,
          rowId: currentRow.id,
          rowBaseName: currentRow.baseName,
          note: currentRow.note,
          vowelHint: meta?.hint || '',
          vowelSymbol: meta?.symbol || '',
          formLabel: meta?.label || '',
          language: script.id,
          audioText: script.getAudioText?.(currentRow),
        };
      })
    : [];

  function handleLevelChange(lvl) {
    setSelectedLevel(lvl);
    setRowIndex(0);
  }

  const swipeHandlers = useSwipe(
    () => setRowIndex(i => Math.min(i + 1, rows.length - 1)),
    () => setRowIndex(i => Math.max(i - 1, 0)),
  );

  return (
    <div className={`page lang-${language}`}>
      {drillRow && (
        <RowDrill
          row={drillRow.row}
          chars={drillRow.chars}
          progress={progress}
          onProgressUpdate={onProgressUpdate}
          onClose={() => setDrillRow(null)}
          dir={script.dir}
        />
      )}
      <h2 className="page-title"><BookOpen size={22} className="page-title-icon" /> Learn Mode</h2>

      {/* Level selector */}
      <div className="level-selector">
        {unlockedLevels.map(l => (
          <button
            key={l.level}
            className={`level-pill ${selectedLevel === l.level ? 'active' : ''}`}
            onClick={() => handleLevelChange(l.level)}
          >
            Lv {l.level}
          </button>
        ))}
      </div>

      {/* Positional/vowel-order forms explainer */}
      {/* Opened automatically for a brand-new learner on Level 1, as a
          fallback for anyone who skipped the Lesson (and its intro). */}
      <details className="tip-box" open={selectedLevel === 1 && getTotalStats(progress, language).seen === 0}>
        <summary><Info size={15} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /> {script.FORMS_EXPLAINER.title}</summary>
        <p>{script.FORMS_EXPLAINER.intro}</p>
        <div className="vowel-order-grid">
          {script.FORM_META.map(meta => (
            <div key={meta.order} className="vowel-order-cell">
              <span className="vo-num">{meta.order}.</span>
              {meta.symbol && <span className="vo-sym">{meta.symbol}</span>}
              <span className="vo-hint">{meta.label ? `${meta.label}: ` : ''}{meta.hint}</span>
            </div>
          ))}
        </div>
      </details>

      {/* Row navigation */}
      {rows.length > 0 && (
        <div className="row-nav">
          <button
            className="row-nav-btn"
            disabled={rowIndex === 0}
            onClick={() => setRowIndex(i => i - 1)}
          >
            ← Prev row
          </button>
          <span className="row-nav-info">
            Row {rowIndex + 1} of {rows.length}
            <br />
            <span className="row-nav-base"><span dir={script.dir}>{currentRow.baseName}</span> — {currentRow.forms[0].romanization} family</span>
          </span>
          <button
            className="row-nav-btn"
            disabled={rowIndex === rows.length - 1}
            onClick={() => setRowIndex(i => i + 1)}
          >
            Next row →
          </button>
        </div>
      )}

      {/* Drill button */}
      {currentRow && (
        <button
          className="btn btn-lesson row-drill-btn"
          onClick={() => setDrillRow({ row: currentRow, chars })}
        >
          <Target size={16} strokeWidth={2.25} /> Drill this row
        </button>
      )}

      {/* Note for the row */}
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
      <LigatureNote row={currentRow} settings={progress.settings} />

      {/* Character cards */}
      <div className="char-cards-grid" {...swipeHandlers}>
        {chars.map(c => {
          const state = getCharState(progress, c.id, language);
          const mastered = isCharMastered(progress, c.id, language);
          return (
            <div
              key={c.id}
              className={`char-card ${mastered ? 'char-mastered' : ''}`}
            >
              <div className="cc-order-badge">
                {c.order}
              </div>
              {mastered && <div className="cc-mastery-star"><Star size={14} strokeWidth={2.25} fill="currentColor" /></div>}
              <div className="cc-char" dir={script.dir}>{c.char}</div>
              <div className="cc-rom">{c.romanization}</div>
              <div className="cc-hint">{c.vowelSymbol ? `${c.vowelSymbol} · ` : ''}{c.vowelHint}</div>
              <button
                className="cc-audio-btn"
                title="Hear pronunciation"
                onClick={() => playCharAudio(c, progress.settings)}
              >
                <Volume2 size={16} strokeWidth={2.25} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Row progress through level */}
      <div className="row-dots">
        {rows.map((_, i) => (
          <button
            key={i}
            className={`row-dot ${i === rowIndex ? 'active' : ''}`}
            onClick={() => setRowIndex(i)}
          />
        ))}
      </div>
    </div>
  );
}
