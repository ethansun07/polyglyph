import { useState } from 'react';
import { findDialect } from '../utils/dialect.js';

// "Your dialect" buttons for Settings and the Phrases page. Top row: None,
// single-country dialects (Egyptian, Iraqi) and groups (Levantine, Gulf,
// Sudanic, Maghrebi). Tapping a group opens a second row with its countries,
// and the learner's choice is always a country (or a single-country dialect),
// never the group itself. See PHRASE_SET.dialects in scripts.js.
export default function DialectPicker({ dialects, value, onChange, label }) {
  const selectedGroup = findDialect(dialects, value)?.parent || null;
  const [openGroup, setOpenGroup] = useState(selectedGroup);
  const group = dialects.find(d => d.id === openGroup);

  // "soon" = nothing written yet; "beta" = written, not yet checked by a native speaker
  const soon = d => (!d.ready ? <span className="pill-soon">soon</span> : d.beta ? <span className="pill-soon">beta</span> : null);

  return (
    <div className="dialect-picker-wrap">
      <div className="dialect-options">
        {label && <span className="dialect-picker-label">{label}</span>}
        {dialects.map(d => {
          const active = d.children ? (selectedGroup === d.id) : value === d.id;
          return (
            <button
              key={d.id}
              className={`level-pill ${active ? 'active' : ''} ${d.children && openGroup === d.id ? 'dialect-group-open' : ''}`}
              onClick={() => {
                if (d.children) { setOpenGroup(g => (g === d.id ? null : d.id)); return; }
                setOpenGroup(null);
                onChange(d.id);
              }}
            >
              {d.label}{d.children && <span className="dialect-caret">{openGroup === d.id ? '▴' : '▾'}</span>}{soon(d)}
            </button>
          );
        })}
      </div>
      {group && (
        <div className="dialect-options dialect-sub-options">
          <span className="dialect-picker-label">Which country?</span>
          {group.children.map(c => (
            <button key={c.id} className={`level-pill ${value === c.id ? 'active' : ''}`} onClick={() => onChange(c.id)}>
              {c.flags.join('')} {c.label}{soon(c)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
