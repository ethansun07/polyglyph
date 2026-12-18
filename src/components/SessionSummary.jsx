import { Lock, LockOpen, Star, PenLine } from 'lucide-react';
import { isCharMastered, getCharState, getLevelProgress, getLangCharsField } from '../utils/progress.js';
import { isWritingMastered, getWritingState } from '../utils/writingProgress.js';
import { auth, signInWithGoogle } from '../utils/firebase.js';
import { getScript, DEFAULT_LANGUAGE } from '../data/scripts.js';

export const SESSION_SIZE = 20;

export default function SessionSummary({
  sessionLog,
  preSessionProgress,
  currentProgress,
  newlyUnlockedLevels = [],
  writeLog = null,
  preWritingProgress = null,
  currentWritingProgress = null,
  onKeepGoing,
  onDone,
  language = DEFAULT_LANGUAGE,
}) {
  const script = getScript(language);
  // A Break-it-apart word (Arabic quiz) logs one question entry (isWord) plus
  // one `letterOnly` entry per letter found: letters feed the mastered /
  // in-progress lists below but aren't separate questions in the score.
  const questions      = sessionLog.filter(e => !e.letterOnly);
  const sessionCorrect = questions.filter(e => e.wasCorrect).length;
  const sessionTotal   = questions.length;
  const pct = sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 0;

  // Unique chars seen this session (first occurrence carries char/romanization)
  const seenMap = new Map();
  for (const entry of sessionLog) {
    if (entry.isWord) continue;
    if (!seenMap.has(entry.charId)) seenMap.set(entry.charId, entry);
  }
  const seenEntries = [...seenMap.values()];

  const newlyMastered = seenEntries.filter(({ charId }) =>
    !isCharMastered(preSessionProgress, charId, language) &&
    isCharMastered(currentProgress, charId, language)
  );

  // All chars practiced this session that aren't (yet) mastered, sorted by correct desc
  const inProgress = seenEntries
    .filter(({ charId }) => !isCharMastered(currentProgress, charId, language))
    .sort((a, b) => {
      const sa = getCharState(currentProgress, a.charId, language);
      const sb = getCharState(currentProgress, b.charId, language);
      return sb.correct - sa.correct;
    });

  const scoreClass = pct >= 80 ? 'score-great' : pct >= 60 ? 'score-ok' : 'score-low';

  // Nudge on a level-up, on the very first-ever completed session (detected
  // by having touched zero characters before this session started, since
  // leveling up alone can take many sessions and a lot of people churn
  // before ever hitting it), and again once Level 1 is fully mastered (not
  // just the 85% needed to unlock Level 2) as a second chance for anyone
  // who missed or dismissed the earlier nudges.
  const isFirstSession = Object.keys(preSessionProgress?.[getLangCharsField(language)] || {}).length === 0;
  const level1JustMastered = !!preSessionProgress &&
    getLevelProgress(preSessionProgress, 1, language).pct < 1 &&
    getLevelProgress(currentProgress, 1, language).pct >= 1;
  const showSignInNudge = (newlyUnlockedLevels.length > 0 || isFirstSession || level1JustMastered)
    && auth.currentUser?.isAnonymous;

  return (
    <div className={`page session-summary lang-${language}`}>
      <h2 className="session-summary-title">Session Complete!</h2>

      {newlyUnlockedLevels.length > 0 && (
        <div className="summary-level-unlock">
          {newlyUnlockedLevels.map(lvl => (
            <div key={lvl} className="level-unlock-banner">
              <span className="unlock-icon-stack">
                <Lock size={20} strokeWidth={2.25} className="unlock-icon-closed" />
                <LockOpen size={20} strokeWidth={2.25} className="unlock-icon-open" />
              </span>
              Level {lvl} unlocked!
            </div>
          ))}
        </div>
      )}

      {showSignInNudge && (
        <div className="summary-signin-nudge">
          <p>You're making real progress as a guest: sign in to save it across devices, forever.</p>
          <button className="btn btn-accent" onClick={signInWithGoogle}>Sign in with Google</button>
        </div>
      )}

      <div className={`summary-score-display ${scoreClass}`}>
        <div className="summary-pct">{pct}%</div>
        <div className="summary-fraction">{sessionCorrect} / {sessionTotal} correct</div>
      </div>

      {newlyMastered.length > 0 && (
        <div className="summary-section">
          <h3 className="summary-section-title"><Star size={17} strokeWidth={2.25} /> Newly Mastered</h3>
          <div className="summary-char-grid">
            {newlyMastered.map(({ charId, char, romanization }) => (
              <div key={charId} className="summary-char-badge badge-mastered">
                <span className="badge-fidel" dir={script.dir}>{char}</span>
                <span className="badge-rom">{romanization}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {inProgress.length > 0 && (
        <div className="summary-section">
          <h3 className="summary-section-title">Progress toward mastery</h3>
          <p className="summary-section-sub">Each dot = 1 correct answer · need 5 at 85%+ to master</p>
          <div className="summary-char-grid">
            {inProgress.map(({ charId, char, romanization }) => {
              const s = getCharState(currentProgress, charId, language);
              const net = Math.max(0, s.correct - s.wrong);
              const filled = Math.min(net, 5);
              const badgeCls = filled >= 4 ? 'badge-almost' : filled >= 2 ? 'badge-midway' : 'badge-new';
              return (
                <div key={charId} className={`summary-char-badge ${badgeCls}`}>
                  <span className="badge-fidel" dir={script.dir}>{char}</span>
                  <span className="badge-rom">{romanization}</span>
                  <div className="badge-dots">
                    {[1, 2, 3, 4, 5].map(i => (
                      <span key={i} className={`badge-dot${i <= filled ? ' dot-filled' : ''}`} />
                    ))}
                  </div>
                  <span className="badge-count">{net}/5</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {writeLog && writeLog.length > 0 && (() => {
        const writeSeenMap = new Map();
        for (const e of writeLog) {
          if (!writeSeenMap.has(e.charId)) writeSeenMap.set(e.charId, e);
        }
        const writeSeen = [...writeSeenMap.values()];
        const newlyWritingMastered = preWritingProgress
          ? writeSeen.filter(({ charId }) =>
              !isWritingMastered(preWritingProgress, charId) &&
              isWritingMastered(currentWritingProgress, charId))
          : [];
        const writingInProgress = writeSeen.filter(({ charId }) =>
          !isWritingMastered(currentWritingProgress, charId));
        return (
          <>
            {newlyWritingMastered.length > 0 && (
              <div className="summary-section">
                <h3 className="summary-section-title"><PenLine size={17} strokeWidth={2.25} /> Writing Mastered</h3>
                <div className="summary-char-grid">
                  {newlyWritingMastered.map(({ charId, char, romanization }) => (
                    <div key={charId} className="summary-char-badge badge-mastered">
                      <span className="badge-fidel" dir={script.dir}>{char}</span>
                      <span className="badge-rom">{romanization}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {writingInProgress.length > 0 && (
              <div className="summary-section">
                <h3 className="summary-section-title"><PenLine size={17} strokeWidth={2.25} /> Writing progress</h3>
                <p className="summary-section-sub">Need net +3 correct to master writing</p>
                <div className="summary-char-grid">
                  {writingInProgress.map(({ charId, char, romanization }) => {
                    const ws = getWritingState(currentWritingProgress, charId);
                    const net = Math.max(0, ws.correct - ws.wrong);
                    const filled = Math.min(net, 3);
                    const badgeCls = filled >= 2 ? 'badge-almost' : filled >= 1 ? 'badge-midway' : 'badge-new';
                    return (
                      <div key={charId} className={`summary-char-badge ${badgeCls}`}>
                        <span className="badge-fidel" dir={script.dir}>{char}</span>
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
          </>
        );
      })()}

      <div className="summary-actions">
        <button className="btn btn-primary" onClick={onKeepGoing}>
          Keep Going →
        </button>
        <button className="btn btn-secondary" onClick={onDone}>
          Done for Now
        </button>
      </div>
    </div>
  );
}
