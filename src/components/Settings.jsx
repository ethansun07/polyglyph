import { useState } from 'react';
import { Settings as SettingsIcon, Type, MessageCircle, AlertTriangle, Info, Star, Check } from 'lucide-react';
import { resetProgress } from '../utils/progress.js';
import { resetWritingProgress } from '../utils/writingProgress.js';
import { resetPhraseProgress } from '../utils/phraseProgress.js';
import { resetNumberProgress } from '../utils/numberProgress.js';
import { resetReadingProgress } from '../utils/readingProgress.js';
import { deleteMainProgressFromCloud, submitFeedback } from '../utils/firebase.js';
import { getScript, DEFAULT_LANGUAGE } from '../data/scripts.js';
import { loadDialect, saveDialect } from '../utils/dialect.js';
import DialectPicker from './DialectPicker.jsx';

export default function Settings({ progress, onProgressUpdate, user }) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackStatus, setFeedbackStatus] = useState(null); // null | 'sending' | 'sent' | 'error'
  const language = progress.settings?.activeLanguage || DEFAULT_LANGUAGE;
  const dialectOptions = getScript(language).PHRASE_SET?.dialects || [];
  const [dialect, setDialectState] = useState(loadDialect);

  async function handleSendFeedback() {
    const message = feedbackText.trim();
    if (!message) return;
    setFeedbackStatus('sending');
    try {
      await submitFeedback(message);
      setFeedbackText('');
      setFeedbackStatus('sent');
    } catch {
      setFeedbackStatus('error');
    }
  }

  function toggleSetting(key) {
    onProgressUpdate({
      ...progress,
      settings: { ...progress.settings, [key]: !progress.settings?.[key] },
    });
  }

  async function handleReset() {
    setResetting(true);
    resetProgress();
    resetWritingProgress();
    resetPhraseProgress();
    resetNumberProgress();
    resetReadingProgress();
    if (user) {
      // Single endpoint wipes char/phrase/number/writing/reading progress + settings
      // server-side. Local state is already cleared above regardless, so a
      // failed request here (e.g. a cold-starting backend) shouldn't block
      // the reload below — otherwise the page never refreshes and every
      // screen keeps showing stale in-memory state (progress, "already
      // read" checkmarks, etc.) even though localStorage is already empty.
      try { await deleteMainProgressFromCloud(); } catch { /* local reset already happened */ }
    }
    window.location.reload();
  }

  return (
    <div className="page">
      <h2 className="page-title"><SettingsIcon size={22} className="page-title-icon" /> Settings</h2>

      {/* Extended characters (only scripts that have optional letters) */}
      {getScript(language).hasExtended && <div className="settings-section">
        <h3 className="settings-section-title"><Type size={16} /> Characters</h3>
        <div className="settings-row">
          <div>
            <div className="settings-row-label">Extended characters</div>
            {/* The toggle is shared, but what it adds depends on the active script */}
            <div className="settings-row-desc">{getScript(language).EXTENDED_SETTING_DESC}</div>
          </div>
          <button
            className={`toggle-btn ${progress.settings?.extendedChars ? 'toggle-on' : ''}`}
            onClick={() => toggleSetting('extendedChars')}
          >
            {progress.settings?.extendedChars ? 'On' : 'Off'}
          </button>
        </div>
      </div>}

      {dialectOptions.length > 1 && (
        <div className="settings-section">
          <h3 className="settings-section-title"><MessageCircle size={16} /> Your dialect</h3>
          <p className="settings-row-desc">
            Everything is taught in Modern Standard Arabic. Pick your dialect to also see notes on letters it
            pronounces differently and on phrases it says differently.
          </p>
          <DialectPicker dialects={dialectOptions} value={dialect} onChange={d => { setDialectState(d); saveDialect(d); }} />
        </div>
      )}

      {/* Mastery */}
      <div className="settings-section">
        <h3 className="settings-section-title"><Info size={16} /> About Mastery</h3>
        <div className="settings-info-box">
          <p><strong>Reading mastery <Star size={13} strokeWidth={2.25} style={{ verticalAlign: 'middle', color: 'var(--gold)' }} /></strong>: net score (correct − wrong) reaches <strong>5</strong>. Affects level unlocks.</p>
          <p><strong>Writing mastery <Star size={13} strokeWidth={2.25} style={{ verticalAlign: 'middle', color: 'var(--gold)' }} /></strong>: net score reaches <strong>3</strong>. Tracked separately, does not affect level unlocks.</p>
          <p><strong>Number mastery <Star size={13} strokeWidth={2.25} style={{ verticalAlign: 'middle', color: 'var(--gold)' }} /></strong>: net score reaches <strong>5</strong>. Tracked separately, does not affect level unlocks.</p>
          <p>Mastery can be lost: getting enough wrong answers drops your net score below the threshold.</p>
          <p>A level <strong>unlocks</strong> when 85% of the previous level's characters reach reading mastery.</p>
          <p>Weak characters appear more often in quizzes; mastered ones appear occasionally for review.</p>
        </div>
      </div>

      {/* Feedback */}
      <div className="settings-section">
        <h3 className="settings-section-title"><MessageCircle size={16} /> Feedback</h3>
        <p className="settings-row-desc">
          Found a bug, or something you wish worked differently? Let me know.
        </p>
        <textarea
          className="feedback-textarea"
          placeholder="What's on your mind?"
          value={feedbackText}
          onChange={e => { setFeedbackText(e.target.value); if (feedbackStatus) setFeedbackStatus(null); }}
          rows={4}
        />
        <button
          className="btn btn-primary"
          onClick={handleSendFeedback}
          disabled={!feedbackText.trim() || feedbackStatus === 'sending'}
        >
          {feedbackStatus === 'sending' ? 'Sending…' : 'Send feedback'}
        </button>
        {feedbackStatus === 'sent'  && <p className="feedback-status feedback-status-ok"><Check size={14} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /> Thanks, feedback sent!</p>}
        {feedbackStatus === 'error' && <p className="feedback-status feedback-status-err">Couldn't send that, try again in a bit.</p>}
      </div>

      {/* Reset */}
      <div className="settings-section settings-danger">
        <h3 className="settings-section-title"><AlertTriangle size={16} /> Reset Progress</h3>
        <p className="settings-row-desc">
          Deletes all progress, streak, and mastery data. Cannot be undone.
        </p>
        {!showConfirm ? (
          <button className="btn btn-danger" onClick={() => setShowConfirm(true)}>
            Reset all progress
          </button>
        ) : (
          <div className="confirm-box">
            <p>Are you sure? All progress will be lost.</p>
            <div className="confirm-btns">
              <button className="btn btn-danger" onClick={handleReset} disabled={resetting}>
                {resetting ? 'Resetting…' : 'Yes, reset everything'}
              </button>
              <button className="btn btn-secondary" onClick={() => setShowConfirm(false)} disabled={resetting}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
