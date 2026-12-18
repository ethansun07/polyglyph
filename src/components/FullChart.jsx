import { useState } from 'react';
import { Grid3x3, Star, Lock } from 'lucide-react';
import { getScript, DEFAULT_LANGUAGE } from '../data/scripts.js';
import { isLevelUnlocked, isCharMastered, getCharState } from '../utils/progress.js';
import { playCharAudio } from '../utils/audio.js';

// Amharic-specific: its supplementary rows split into two named categories,
// each with its own explainer (see the `script.id === 'amharic'` branch
// below). Any other script's extended rows (e.g. Arabic's hamza seats) are
// a single undifferentiated group, using `script.EXTENDED_INFO` instead.
const LABIOVELAR_INFO = 'Labiovelar characters add a "w" rounding to their base consonant: ቋ (qwa) comes from ቀ (q). The wa-form (order 4) appears in common words: ቋንቋ (language), ጓደኛ (friend), ኋላ (after/later). Other orders are rare. Enable in Settings → Extended characters to include them in quizzes.';
const ARCHAIC_INFO = 'Archaic characters are Ge\'ez holdovers that sound identical to more common modern letters: ኸ sounds the same as ሀ. They appear mainly in religious texts and older literature. Enable in Settings → Extended characters to include them in quizzes.';

function isSupplementary(row) {
  return !!(row.archaic || row.labiovelar || row.extended);
}

export default function FullChart({ progress, language = DEFAULT_LANGUAGE }) {
  const script = getScript(language);
  const [openInfoKey, setOpenInfoKey] = useState(null); // e.g. 'labiovelar-4' or 'extended-4'

  const coreRows = script.ROWS.filter(r => !isSupplementary(r));
  const extRows  = script.ROWS.filter(isSupplementary);
  const coreCharCount = coreRows.reduce((sum, r) => sum + r.forms.length, 0);
  const extCharCount  = extRows.reduce((sum, r) => sum + r.forms.length, 0);

  function renderRow(row, unlocked) {
    const labelRom = row.forms[0].romanization;
    return (
      <div key={row.id} className={`chart-row ${isSupplementary(row) ? 'chart-row-supplementary' : ''}`}>
        <div className="chart-row-label">
          <span className="chart-row-base" dir={script.dir}>{row.baseName}</span>
          <span className="chart-row-id">{labelRom}</span>
        </div>
        <div className="chart-row-cells">
          {script.FORM_META.map(meta => {
            const form = row.forms.find(f => f.order === meta.order);
            if (!form) return (
              <div key={`${row.id}_empty_${meta.order}`} className="chart-cell chart-cell-empty" />
            );
            const { char, romanization } = form;
            const charId = `${row.id}_${form.order}`;
            const mastered = unlocked && isCharMastered(progress, charId, language);
            const state = unlocked ? getCharState(progress, charId, language) : null;
            const seen = state && state.seen > 0;
            return (
              <button
                key={charId}
                className={`chart-cell ${unlocked ? '' : 'chart-cell-locked'} ${mastered ? 'chart-cell-mastered' : ''} ${seen && !mastered ? 'chart-cell-seen' : ''}`}
                onClick={() => {
                  if (!unlocked) return;
                  playCharAudio(
                    {
                      char, romanization, rowId: row.id, order: form.order,
                      rowBaseName: row.baseName, note: row.note,
                      language, audioText: script.getAudioText?.(row),
                    },
                    progress.settings
                  );
                }}
                title={unlocked
                  ? mastered
                    ? `${char} = ${romanization} · Mastered`
                    : state && state.seen > 0
                      ? `${char} = ${romanization} · ${Math.max(0, state.correct - state.wrong)}/5`
                      : `${char} = ${romanization}`
                  : 'Locked'}
                disabled={!unlocked}
              >
                <span className="chart-cell-char" dir={script.dir}>{char}</span>
                <span className="chart-cell-rom">{romanization}</span>
                {mastered && <span className="chart-cell-star"><Star size={11} strokeWidth={2.25} fill="currentColor" /></span>}
                {seen && !mastered && (
                  <div className="chart-cell-bar">
                    <div
                      className="chart-cell-bar-fill"
                      style={{ width: `${Math.min((Math.max(0, state.correct - state.wrong) / 5) * 100, 100)}%` }}
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h2 className="page-title"><Grid3x3 size={22} className="page-title-icon" /> Full {script.shortLabel} Chart</h2>
      <p className="page-sub">
        {coreRows.length} core rows · {coreCharCount} characters + {extCharCount} extended. Locked levels are shown dimmed.
      </p>

      {/* Form/order header key */}
      <div className="chart-order-key">
        <span className="chart-key-label">{script.id === 'amharic' ? 'Order:' : 'Form:'}</span>
        {script.FORM_META.map(meta => (
          <span key={meta.order} className="chart-key-cell">
            <strong>{meta.order}</strong> {meta.symbol || meta.label}
          </span>
        ))}
      </div>

      {script.LEVELS.map(lvl => {
        const unlocked = isLevelUnlocked(progress, lvl.level, language);
        const lvlRows = script.ROWS.filter(r => lvl.rowIds.includes(r.id));
        const coreLvlRows = lvlRows.filter(r => !isSupplementary(r));
        const suppRows = lvlRows.filter(isSupplementary);
        return (
          <div key={lvl.level} className={`chart-level ${unlocked ? '' : 'chart-level-locked'}`}>
            <div className="chart-level-header">
              <span className="chart-level-badge">
                {unlocked ? `Level ${lvl.level}` : <><Lock size={13} strokeWidth={2.25} /> Level {lvl.level}</>}
              </span>
              {!unlocked && (
                <span className="chart-locked-msg">
                  Master Level {lvl.level - 1} to unlock
                </span>
              )}
            </div>
            <div className="chart-rows">
              {coreLvlRows.map(row => renderRow(row, unlocked))}
            </div>
            {suppRows.length > 0 && script.id === 'amharic' && (() => {
              const labRows = suppRows.filter(r => r.labiovelar);
              const archRows = suppRows.filter(r => r.archaic);
              return (
                <>
                  {labRows.length > 0 && (
                    <>
                      <div className="chart-supp-divider">
                        Labiovelar
                        <button
                          className="chart-supp-info-btn"
                          onClick={() => { const k = `labiovelar-${lvl.level}`; setOpenInfoKey(openInfoKey === k ? null : k); }}
                          aria-label="What are labiovelar characters?"
                        >ⓘ</button>
                      </div>
                      {openInfoKey === `labiovelar-${lvl.level}` && (
                        <div className="chart-supp-info-box">{LABIOVELAR_INFO}</div>
                      )}
                      <div className="chart-rows">
                        {labRows.map(row => renderRow(row, unlocked))}
                      </div>
                    </>
                  )}
                  {archRows.length > 0 && (
                    <>
                      <div className="chart-supp-divider">
                        Archaic
                        <button
                          className="chart-supp-info-btn"
                          onClick={() => { const k = `archaic-${lvl.level}`; setOpenInfoKey(openInfoKey === k ? null : k); }}
                          aria-label="What are archaic characters?"
                        >ⓘ</button>
                      </div>
                      {openInfoKey === `archaic-${lvl.level}` && (
                        <div className="chart-supp-info-box">{ARCHAIC_INFO}</div>
                      )}
                      <div className="chart-rows">
                        {archRows.map(row => renderRow(row, unlocked))}
                      </div>
                    </>
                  )}
                </>
              );
            })()}
            {suppRows.length > 0 && script.id !== 'amharic' && (
              <>
                <div className="chart-supp-divider">
                  Extended
                  <button
                    className="chart-supp-info-btn"
                    onClick={() => { const k = `extended-${lvl.level}`; setOpenInfoKey(openInfoKey === k ? null : k); }}
                    aria-label="What are extended characters?"
                  >ⓘ</button>
                </div>
                {openInfoKey === `extended-${lvl.level}` && script.EXTENDED_INFO && (
                  <div className="chart-supp-info-box">{script.EXTENDED_INFO}</div>
                )}
                <div className="chart-rows">
                  {suppRows.map(row => renderRow(row, unlocked))}
                </div>
              </>
            )}
          </div>
        );
      })}

    </div>
  );
}
