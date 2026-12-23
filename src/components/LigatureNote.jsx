import { Volume2 } from 'lucide-react';
import { playCharAudio } from '../utils/audio.js';

// Box on a letter's Lesson/Learn cards for a row with a `ligature` (Arabic ل:
// ل + ا is always written لا). Examples play /audio/lig_w_{key}.mp3, the same
// ids getLessonExamples() in arabic.js generates audio for.
export default function LigatureNote({ row, settings }) {
  const lig = row?.ligature;
  if (!lig) return null;
  const items = lig.examples.map(e => {
    const key = e.id.replace(/^lig_/, '');
    return { id: `lig_w_${key}`, rowId: 'lig_w', order: key, char: e.text, romanization: e.rom, meaning: e.meaning, audioText: e.text, language: 'arabic' };
  });
  return (
    <div className="ligature-note">
      <div className="ligature-title" dir="rtl"><bdi>{lig.title}</bdi></div>
      <p className="ligature-text">{lig.text}</p>
      <div className="vowel-example-row">
        {items.map(item => (
          <button key={item.id} className="vowel-example-btn" onClick={() => playCharAudio(item, settings ?? { audioEnabled: true })}>
            <span className="vowel-example-char" dir="rtl">{item.char}</span>
            <span className="vowel-example-rom">{item.romanization} <Volume2 size={12} strokeWidth={2.25} style={{ verticalAlign: 'middle' }} /></span>
            <span className="vowel-example-meaning">{item.meaning}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
