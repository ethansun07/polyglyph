import { useState } from 'react';
import { Languages, MessageCircle } from 'lucide-react';
import { SCRIPTS } from '../data/scripts.js';
import { saveDialect } from '../utils/dialect.js';

// First-run script choice — shown once, only to accounts with zero existing
// progress AND no `activeLanguage` set yet (see App.jsx's `isNewUser` check).
// Not a gate: the header dropdown lets anyone switch again anytime after.
// Scripts with dialect options (Arabic) get one more optional question, whose
// answer adds dialect notes to letters and phrases; it can be changed in
// Settings or on the Phrases page.
// startWithDialectFor: skip straight to the dialect question for that script.
// Used when someone who's past the first-visit picker (e.g. an existing Amharic
// learner) switches to Arabic for the first time from the header.
export default function LanguagePicker({ onSelect, startWithDialectFor = null }) {
  const [askDialectFor, setAskDialectFor] = useState(startWithDialectFor);
  const [group, setGroup] = useState(null);   // a dialect group whose countries are showing

  function pickScript(s) {
    const dialects = (s.PHRASE_SET?.dialects || []).filter(d => d.id !== 'none');
    if (dialects.length > 0) setAskDialectFor(s);
    else onSelect(s.id);
  }

  function pickDialect(dialect) {
    saveDialect(dialect);
    onSelect(askDialectFor.id);
  }

  // Step 3: a dialect group (Levantine, Gulf, Sudanic, Maghrebi) was tapped, pick the country
  if (askDialectFor && group) {
    return (
      <div className="lang-picker-overlay">
        <div className="lang-picker-sheet">
          <MessageCircle size={28} strokeWidth={1.75} className="lang-picker-icon" />
          <h2 className="lang-picker-title">{group.label}: which country?</h2>
          <p className="lang-picker-sub">Dialects differ between countries, so this picks the right notes for you.</p>
          <div className="lang-picker-grid">
            {group.children.map(c => (
              <button key={c.id} className="lang-picker-card" onClick={() => pickDialect(c.id)}>
                <span className="lang-picker-flags">{c.flags.join('')}</span>
                <span className="lang-picker-label">{c.label}</span>
                <span className="lang-picker-sublabel">{c.countries}</span>
                {!c.ready ? <span className="lang-picker-soon">coming soon</span> : c.beta && <span className="lang-picker-soon">beta</span>}
              </button>
            ))}
          </div>
          <button className="lesson-skip-intro-link" onClick={() => setGroup(null)}>← Back</button>
        </div>
      </div>
    );
  }

  if (askDialectFor) {
    const dialects = askDialectFor.PHRASE_SET.dialects.filter(d => d.id !== 'none');
    return (
      <div className="lang-picker-overlay">
        <div className="lang-picker-sheet">
          <MessageCircle size={28} strokeWidth={1.75} className="lang-picker-icon" />
          <h2 className="lang-picker-title">Do you hear a dialect at home?</h2>
          <p className="lang-picker-sub">
            You'll learn Modern Standard Arabic, the Arabic used in writing. Pick a dialect to also see notes on
            how it pronounces some letters and says common phrases. You can change this in Settings.
          </p>
          <div className="lang-picker-grid">
            {dialects.map(d => (
              <button key={d.id} className="lang-picker-card" onClick={() => (d.children ? setGroup(d) : pickDialect(d.id))}>
                <span className="lang-picker-flags">{d.flags.join('')}</span>
                <span className="lang-picker-label">{d.label}</span>
                <span className="lang-picker-sublabel">{d.countries}</span>
                {!d.ready ? <span className="lang-picker-soon">coming soon</span> : d.beta && <span className="lang-picker-soon">beta</span>}
              </button>
            ))}
            {/* Declining is a real choice, so these are cards like the others,
                not a "Skip" link. Both mean "no dialect notes". */}
            <button className="lang-picker-card lang-picker-card-plain" onClick={() => pickDialect('none')}>
              <span className="lang-picker-label">Just Standard Arabic</span>
            </button>
            <button className="lang-picker-card lang-picker-card-plain" onClick={() => pickDialect('none')}>
              <span className="lang-picker-label">My dialect isn't listed</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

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
              onClick={() => pickScript(s)}
            >
              <span className="lang-picker-flag">{s.flag}</span>
              <span className="lang-picker-label">{s.label}</span>
              {s.beta && <span className="lang-picker-soon">beta</span>}
              {s.sublabel && <span className="lang-picker-sublabel">{s.sublabel}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
