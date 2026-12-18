import { Languages } from 'lucide-react';
import { SCRIPTS } from '../data/scripts.js';

// First-run script choice — shown once, only to accounts with zero existing
// progress AND no `activeLanguage` set yet (see App.jsx's `isNewUser` check).
// Not a gate: the header dropdown lets anyone switch again anytime after.
export default function LanguagePicker({ onSelect }) {
  return (
    <div className="lang-picker-overlay">
      <div className="lang-picker-sheet">
        <Languages size={28} strokeWidth={1.75} className="lang-picker-icon" />
        <h2 className="lang-picker-title">Which script do you want to learn?</h2>
        <p className="lang-picker-sub">You can switch anytime from the header.</p>
        <div className="lang-picker-grid">
          {Object.values(SCRIPTS).map(s => (
            <button
              key={s.id}
              className="lang-picker-card"
              onClick={() => onSelect(s.id)}
            >
              <span className="lang-picker-flag">{s.flag}</span>
              <span className="lang-picker-label">{s.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
