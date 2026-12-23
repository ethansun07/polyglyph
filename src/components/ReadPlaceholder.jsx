import { Lock, BookOpen } from 'lucide-react';
import { getScript } from '../data/scripts.js';
import { getHighestUnlockedLevel, isReadModeUnlocked } from '../utils/progress.js';

// Read tab for a script that has no reading content yet (Arabic, 2026-12-18).
// Same lock as a script with content (READ_MIN_LEVEL in scripts.js), so the
// gate is already in place when passages are added; once unlocked it says
// they're coming rather than showing another script's passages.
export default function ReadPlaceholder({ progress, language }) {
  const script = getScript(language);
  const level = getHighestUnlockedLevel(progress, language);
  const unlocked = isReadModeUnlocked(progress, language);

  return (
    <div className={`page lang-${language}`}>
      <div className="read-locked">
        <div className="read-locked-icon">
          {unlocked ? <BookOpen size={45} strokeWidth={1.75} /> : <Lock size={45} strokeWidth={1.75} />}
        </div>
        <h3 className="read-locked-title">{unlocked ? 'Reading passages coming soon' : 'Read Mode Locked'}</h3>
        <p className="read-locked-sub">
          {unlocked
            ? `${script.shortLabel} sentences and short stories are on the way. Until then, the word drill and phrases are the best reading practice.`
            : `Unlocks at Level ${script.READ_MIN_LEVEL}, once you know most of the alphabet. You're at Level ${level} of ${script.LEVELS.length} now, keep going!`}
        </p>
      </div>
    </div>
  );
}
