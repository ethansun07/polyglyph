import { useTrackActivity } from '../utils/activity.js';
import { useState, useRef, useEffect } from 'react';
import { ScrollText, Check, Lock, MessagesSquare, Volume2, Bookmark, Sparkles } from 'lucide-react';
import { SENTENCES, DIALOGUES, CONNECTOR_NOTE } from '../data/readingSentences.js';
import { STORIES } from '../data/stories.js';
import { getHighestUnlockedLevel, isReadModeUnlocked } from '../utils/progress.js';
import { LEVELS } from '../data/fidel.js';
import {
  loadReadingProgress, saveReadingProgress,
  isRead, isBookmarked, markRead, toggleBookmark,
} from '../utils/readingProgress.js';
import {
  auth, onAuthChange,
  loadReadingProgressFromCloud, saveReadingProgressFromCloud,
  generateSentence, saveGeneratedSentence, loadSavedGeneratedSentences,
  deleteSavedGeneratedSentence, fetchGeneratedAudio, fetchGeneratedWordAudio,
} from '../utils/firebase.js';
import { PUNCTUATION } from '../data/fidel.js';
import { playSentenceAudio, playSentenceWordAudio, playDialogueLineAudio, playStoryPageAudio, playAudioFromBase64 } from '../utils/audio.js';

// ─── Reading Tips (collapsible, combines connector + punctuation notes) ─────
// Was two separate collapsible rows stacked on top of each other; merged into
// one so the page doesn't open with a wall of toggles before any real content.
function ReadingTips() {
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState('connectors');

  return (
    <div className="grammar-note">
      <button className="grammar-note-toggle" onClick={() => setOpen(o => !o)}>
        Reading Tips {open ? '▲' : '▼'}
      </button>
      {open && (
        <div className="grammar-note-body">
          <div className="grammar-note-subtabs">
            <button
              className={`grammar-note-subtab ${sub === 'connectors' ? 'active' : ''}`}
              onClick={() => setSub('connectors')}
            >{CONNECTOR_NOTE.title}</button>
            <button
              className={`grammar-note-subtab ${sub === 'punctuation' ? 'active' : ''}`}
              onClick={() => setSub('punctuation')}
            >፣ Punctuation</button>
          </div>
          <ul>
            {sub === 'connectors'
              ? CONNECTOR_NOTE.body.map((line, i) => <li key={i}>{line}</li>)
              : PUNCTUATION.map(p => (
                  <li key={p.char}>
                    <span style={{ fontFamily: 'serif', fontSize: '1.1em', marginRight: '0.4em' }}>{p.char}</span>
                    <strong>{p.name}</strong> — {p.description}
                  </li>
                ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ─── Section Header (distinguishes generated vs. curated sentences) ─────────
function ReadSectionHeader({ icon, title, description, tone }) {
  return (
    <div className={`read-section-header read-section-header-${tone}`}>
      <div className="read-section-header-title">{icon}<span>{title}</span></div>
      <p className="read-section-header-desc">{description}</p>
    </div>
  );
}

// ─── Individual Sentence Card (word-by-word reveal) ───────────────────────────
function SentenceCard({
  sentence, settings, read, onRead, bookmarked, onToggleBookmark,
  onPlayAudio, onPlayWordAudio, bookmarkTitle,
}) {
  const [revealed, setRevealed]   = useState(new Set());
  const [showMeaning, setMeaning] = useState(false);

  const playAudio     = onPlayAudio     || (() => playSentenceAudio(sentence, settings));
  const playWordAudio = onPlayWordAudio || ((i, word) => playSentenceWordAudio(sentence.id, i, word.amharic, settings));

  function toggleWord(i) {
    onRead();
    playWordAudio(i, sentence.words[i]);
    setRevealed(prev => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i); else next.add(i);
      return next;
    });
  }

  const anyRevealed = revealed.size > 0 || showMeaning;

  return (
    <div className={`sentence-card ${read ? 'read-card-seen' : ''}`}>
      <div className="read-card-badges">
        {read && <span className="read-seen-check" title="Already read"><Check size={15} strokeWidth={2.5} /></span>}
        <button
          className={`read-bookmark-btn ${bookmarked ? 'bookmarked' : ''}`}
          onClick={onToggleBookmark}
          title={bookmarkTitle || (bookmarked ? 'Remove bookmark' : 'Bookmark this sentence')}
        >
          <Bookmark size={16} strokeWidth={2.25} fill={bookmarked ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="sentence-words">
        {sentence.words.map((word, i) => {
          const isOpen = revealed.has(i);
          return (
            <button
              key={i}
              className={`sentence-word-btn ${isOpen ? 'word-open' : ''}`}
              onClick={() => toggleWord(i)}
            >
              <span className="sentence-word-amharic">{word.amharic}</span>
              {isOpen && <span className="sentence-word-meaning">{word.meaning}</span>}
            </button>
          );
        })}
      </div>

      {showMeaning && (
        <div className="sentence-full-meaning">{sentence.meaning}</div>
      )}

      <div className="sentence-card-actions">
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => { onRead(); setMeaning(m => !m); }}
        >
          {showMeaning ? 'Hide translation' : 'Show translation'}
        </button>
        <button
          className="btn btn-ghost btn-sm"
          onClick={playAudio}
          title="Play audio"
        ><Volume2 size={15} strokeWidth={2.25} /></button>
        {anyRevealed && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => { setRevealed(new Set()); setMeaning(false); }}
          >Reset</button>
        )}
      </div>
    </div>
  );
}

// ─── Dialogue Card (line-by-line reveal, chat-bubble style) ──────────────────
// Collapsed by default (just the title), same reasoning as StoryCard: a full
// dialogue's lines take up more space than a single sentence would.
function DialogueCard({ dialogue, settings, read, onRead, bookmarked, onToggleBookmark }) {
  const [open, setOpen] = useState(false);
  const [revealed, setRevealed] = useState(new Set());
  const [showAll, setShowAll]   = useState(false);

  function toggleLine(i) {
    onRead();
    setRevealed(prev => {
      const next = new Set(prev);
      if (next.has(i)) {
        next.delete(i);
      } else {
        next.add(i);
        playDialogueLineAudio(dialogue.id, i, dialogue.lines[i].amharic, settings);
      }
      return next;
    });
  }

  const anyRevealed = revealed.size > 0 || showAll;

  return (
    <div className={`dialogue-card ${read ? 'read-card-seen' : ''}`}>
      <div className="read-card-badges">
        {read && <span className="read-seen-check" title="Already read"><Check size={15} strokeWidth={2.5} /></span>}
        <button
          className={`read-bookmark-btn ${bookmarked ? 'bookmarked' : ''}`}
          onClick={onToggleBookmark}
          title={bookmarked ? 'Remove bookmark' : 'Bookmark this dialogue'}
        >
          <Bookmark size={16} strokeWidth={2.25} fill={bookmarked ? 'currentColor' : 'none'} />
        </button>
      </div>

      <button className="dialogue-card-title dialogue-title-toggle" onClick={() => setOpen(o => !o)}>
        <span>
          <span className="para-title-amharic">{dialogue.title}</span>
          <span className="para-title-meaning">{dialogue.titleMeaning}</span>
        </span>
        <span className="story-toggle-arrow">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <>
          <div className="dialogue-lines">
            {dialogue.lines.map((line, i) => {
              const isOpen = showAll || revealed.has(i);
              return (
                <div key={i} className={`dialogue-line dialogue-line-${line.speaker.toLowerCase()}`}>
                  <span className="dialogue-speaker">{line.speaker}</span>
                  <div className="dialogue-bubble-wrap">
                    <button
                      className={`dialogue-bubble ${isOpen ? 'bubble-open' : ''}`}
                      onClick={() => toggleLine(i)}
                    >
                      <span className="dialogue-amharic">{line.amharic}</span>
                      {isOpen && <span className="dialogue-translation">{line.meaning}</span>}
                    </button>
                    <button
                      className="btn btn-ghost btn-sm dialogue-audio-btn"
                      onClick={() => playDialogueLineAudio(dialogue.id, i, line.amharic, settings)}
                      title="Play audio"
                    ><Volume2 size={15} strokeWidth={2.25} /></button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="sentence-card-actions">
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => { onRead(); setShowAll(a => !a); }}
            >
              {showAll ? 'Hide all translations' : 'Show all translations'}
            </button>
            {anyRevealed && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => { setRevealed(new Set()); setShowAll(false); }}
              >Reset</button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Story Card (short real story, tap a page to reveal its meaning + hear it) ───
// Collapsed by default (just the title) since a full story's pages take up
// a lot more vertical space than a single sentence or short dialogue would,
// same reasoning as the collapsible browse-mode phrase categories.
function StoryCard({ story, settings, read, onRead, bookmarked, onToggleBookmark }) {
  const [open, setOpen] = useState(false);
  const [revealed, setRevealed] = useState(new Set());

  function togglePage(i) {
    onRead();
    playStoryPageAudio(story.id, i, story.pages[i].amharic, settings);
    setRevealed(prev => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i); else next.add(i);
      return next;
    });
  }

  return (
    <div className={`story-card ${read ? 'read-card-seen' : ''}`}>
      <div className="read-card-badges">
        {read && <span className="read-seen-check" title="Already read"><Check size={15} strokeWidth={2.5} /></span>}
        <button
          className={`read-bookmark-btn ${bookmarked ? 'bookmarked' : ''}`}
          onClick={onToggleBookmark}
          title={bookmarked ? 'Remove bookmark' : 'Bookmark this story'}
        >
          <Bookmark size={16} strokeWidth={2.25} fill={bookmarked ? 'currentColor' : 'none'} />
        </button>
      </div>

      <button className="story-title story-title-toggle" onClick={() => setOpen(o => !o)}>
        <span>
          {story.title}
          {story.titleMeaning && <span className="story-title-meaning"> — {story.titleMeaning}</span>}
        </span>
        <span className="story-toggle-arrow">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <>
          <div className="story-pages">
            {story.pages.map((page, i) => {
              const isOpen = revealed.has(i);
              return (
                <button key={i} className={`story-page ${isOpen ? 'story-page-open' : ''}`} onClick={() => togglePage(i)}>
                  <span className="story-page-text">{page.amharic}</span>
                  {isOpen && <span className="story-page-meaning">{page.meaning}</span>}
                </button>
              );
            })}
          </div>

          <div className="story-credit">
            {story.credit.text && `Text: ${story.credit.text}. `}
            {story.credit.illustration && `Illustration: ${story.credit.illustration}. `}
            {story.credit.translation && `Amharic translation: ${story.credit.translation}. `}
            {story.credit.license} · {story.credit.source}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Locked Screen ────────────────────────────────────────────────────────────
// Read mode is guaranteed useless before someone can decode most of the
// alphabet, so this only blocks brand-new learners — see LOG.md for why a
// full re-gate replaced the earlier "no gate at all" version.
function LockedScreen({ progress }) {
  // Read mode content is Amharic-only in v1 (see STATE.md).
  const currentLevel = getHighestUnlockedLevel(progress, 'amharic');
  return (
    <div className="read-locked">
      <div className="read-locked-icon"><Lock size={45} strokeWidth={1.75} /></div>
      <h3 className="read-locked-title">Read Mode Locked</h3>
      <p className="read-locked-sub">
        Unlocks once you're comfortable with most of the alphabet, around Level 6.
        You're at Level {currentLevel} of {LEVELS.length} now, keep going!
      </p>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function SentenceReader({ progress }) {
  const [tab, setTab] = useState('sentences');
  const [passagesSubTab, setPassagesSubTab] = useState('stories');
  useTrackActivity(tab === 'passages' ? `read:${passagesSubTab}` : `read:${tab}`, 'amharic');
  const [readingProgress, setReadingProgress] = useState(() => loadReadingProgress());
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [generated, setGenerated]     = useState(null);
  const [generating, setGenerating]   = useState(false);
  const [generateError, setGenerateError] = useState(null);
  const [savedGenerated, setSavedGenerated] = useState([]);
  // Sentences already shown this browsing session (not persisted), so the
  // server can steer Gemini away from repeating one it just gave this user.
  const recentGeneratedTexts = useRef([]);
  const prevUid = useRef(null);

  // Every visitor (guest or not) has a real uid, so this just re-syncs
  // whenever the active identity changes — no merge needed, cloud always
  // wins, since progress is never written anywhere but through the API.
  useEffect(() => {
    return onAuthChange(firebaseUser => {
      if (!firebaseUser) return; // brief bootstrap window; App.jsx handles it
      if (prevUid.current && prevUid.current !== firebaseUser.uid) {
        setReadingProgress({});
        setSavedGenerated([]);
      }
      prevUid.current = firebaseUser.uid;
      loadReadingProgressFromCloud().then(data => {
        // Bail if the signed-in identity changed while this fetch was in
        // flight — applying a stale response would leak one user's
        // bookmarks/read-status onto a different account.
        if (auth.currentUser?.uid !== firebaseUser.uid) return;
        setReadingProgress(data || {});
        saveReadingProgress(data || {});
      }).catch(() => {});
      loadSavedGeneratedSentences().then(rows => {
        if (auth.currentUser?.uid !== firebaseUser.uid) return;
        setSavedGenerated(rows || []);
      }).catch(() => {});
    });
  }, []);

  async function handleGenerate() {
    setGenerating(true);
    setGenerateError(null);
    try {
      const sentence = await generateSentence(recentGeneratedTexts.current);
      setGenerated(sentence);
      recentGeneratedTexts.current = [sentence.amharic, ...recentGeneratedTexts.current].slice(0, 20);
    } catch (err) {
      setGenerateError(err.message || "Couldn't generate a sentence right now, try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleSaveGenerated() {
    if (!generated) return;
    const toSave = generated;
    setGenerated(null);
    setSavedGenerated(prev => [{ ...toSave, type: 'sentence' }, ...prev]);
    try {
      await saveGeneratedSentence(toSave);
    } catch {
      // Saved optimistically in local state; a failed request here just
      // means it won't survive a reload, not worth a user-facing error.
    }
  }

  async function handleRemoveSavedGenerated(id) {
    setSavedGenerated(prev => prev.filter(s => s.id !== id));
    deleteSavedGeneratedSentence(id).catch(() => {});
  }

  async function handlePlaySavedGeneratedAudio(id) {
    try {
      const { audioBase64 } = await fetchGeneratedAudio(id);
      playAudioFromBase64(audioBase64, progress.settings);
    } catch {
      // Silent — audio just won't play this time.
    }
  }

  // Generated sentences have no pre-recorded per-word MP3s (the words are
  // dynamic), so unlike curated sentences this can't fall back to browser
  // speechSynthesis-only — that's silent on a browser/OS with no Amharic
  // voice installed. Real backend TTS instead, same as the full-sentence
  // audio already uses.
  async function handlePlayGeneratedWordAudio(word) {
    try {
      const { audioBase64 } = await fetchGeneratedWordAudio(word.amharic);
      playAudioFromBase64(audioBase64, progress.settings);
    } catch {
      // Silent — audio just won't play this time.
    }
  }

  function handleMarkRead(id) {
    if (isRead(readingProgress, id)) return;
    const updated = markRead(readingProgress, id);
    setReadingProgress(updated);
    saveReadingProgress(updated);
    saveReadingProgressFromCloud(updated).catch(() => {});
  }

  function handleToggleBookmark(id) {
    const updated = toggleBookmark(readingProgress, id);
    setReadingProgress(updated);
    saveReadingProgress(updated);
    saveReadingProgressFromCloud(updated).catch(() => {});
  }

  const sentencesReadCount = SENTENCES.filter(s => isRead(readingProgress, s.id)).length;
  const dialoguesReadCount = DIALOGUES.filter(d => isRead(readingProgress, d.id)).length;
  const storiesReadCount   = STORIES.filter(s => isRead(readingProgress, s.id)).length;

  const visibleSentences = bookmarkedOnly ? SENTENCES.filter(s => isBookmarked(readingProgress, s.id)) : SENTENCES;
  const visibleDialogues = bookmarkedOnly ? DIALOGUES.filter(d => isBookmarked(readingProgress, d.id)) : DIALOGUES;
  const visibleStories   = bookmarkedOnly ? STORIES.filter(s => isBookmarked(readingProgress, s.id))   : STORIES;

  const cardRefs = useRef(new Map());

  function scrollToFirstUnread(list) {
    const target = list.find(item => !isRead(readingProgress, item.id));
    if (!target) return;
    cardRefs.current.get(target.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  if (!isReadModeUnlocked(progress)) {
    return (
      <div className="page">
        <h2 className="page-title"><ScrollText size={22} className="page-title-icon" /> Read</h2>
        <LockedScreen progress={progress} />
      </div>
    );
  }

  return (
    <div className="page">
      <h2 className="page-title"><ScrollText size={22} className="page-title-icon" /> Read</h2>
      <p className="page-sub">
        Tap any word or sentence to reveal its meaning. Try reading aloud first.
      </p>

      <ReadingTips />

      <div className="writing-mode-tabs">
        <button
          className={`writing-mode-tab ${tab === 'sentences' ? 'active' : ''}`}
          onClick={() => setTab('sentences')}
        >Sentences ({sentencesReadCount}/{SENTENCES.length})</button>
        <button
          className={`writing-mode-tab ${tab === 'passages' ? 'active' : ''}`}
          onClick={() => setTab('passages')}
        >Passages ({dialoguesReadCount}/{DIALOGUES.length})</button>
        <button
          className={`read-bookmark-filter ${bookmarkedOnly ? 'active' : ''}`}
          onClick={() => setBookmarkedOnly(v => !v)}
          title={bookmarkedOnly ? 'Showing bookmarked only' : 'Show bookmarked only'}
        >
          <Bookmark size={16} strokeWidth={2.25} fill={bookmarkedOnly ? 'currentColor' : 'none'} />
        </button>
      </div>

      {tab === 'sentences' && (
        <>
          {(!bookmarkedOnly || savedGenerated.length > 0) && (
            <section className="read-generate-section">
              <ReadSectionHeader
                tone="generate"
                icon={<Sparkles size={16} strokeWidth={2.25} />}
                title={bookmarkedOnly ? 'Saved generated sentences' : 'Generate your own'}
                description={bookmarkedOnly
                  ? 'Sentences you generated and chose to keep. Turn off the bookmark filter to generate new ones.'
                  : "AI-generated on the spot, drawing on the full Amharic language, not just what's taught in this app. Best once you already understand spoken Amharic and just want more script-reading practice. Tap the bookmark icon to save one."}
              />

              {!bookmarkedOnly && (
                <div className="read-generate-bar">
                  <button className="btn btn-primary btn-sm" onClick={handleGenerate} disabled={generating}>
                    <Sparkles size={15} strokeWidth={2.25} className={generating ? 'spin' : ''} />
                    {generating ? 'Generating…' : generated ? 'Generate another' : 'Generate a sentence'}
                  </button>
                  {generateError && <p className="read-generate-error">{generateError}</p>}
                  {generated && (
                    <SentenceCard
                      sentence={generated}
                      settings={progress.settings}
                      read={false}
                      onRead={() => {}}
                      bookmarked={false}
                      onToggleBookmark={handleSaveGenerated}
                      bookmarkTitle="Save this sentence"
                      onPlayAudio={() => playAudioFromBase64(generated.audioBase64, progress.settings)}
                      onPlayWordAudio={(i, word) => handlePlayGeneratedWordAudio(word)}
                    />
                  )}
                </div>
              )}

              {savedGenerated.length > 0 && (
                <div className="read-generate-saved">
                  {!bookmarkedOnly && <p className="read-generate-saved-title">Saved</p>}
                  <div className="sentence-list">
                    {savedGenerated.map(s => (
                      <SentenceCard
                        key={s.id}
                        sentence={s}
                        settings={progress.settings}
                        read={false}
                        onRead={() => {}}
                        bookmarked={true}
                        onToggleBookmark={() => handleRemoveSavedGenerated(s.id)}
                        bookmarkTitle="Remove from saved"
                        onPlayAudio={() => handlePlaySavedGeneratedAudio(s.id)}
                        onPlayWordAudio={(i, word) => handlePlayGeneratedWordAudio(word)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          <section className="read-practice-section">
            <ReadSectionHeader
              tone="curated"
              icon={<ScrollText size={16} strokeWidth={2.25} />}
              title={bookmarkedOnly ? 'Bookmarked practice sentences' : 'Practice sentences'}
              description="Built entirely from the phrases and words you've already learned in Phrases mode, a curated set that's always safe to read even before you know much spoken Amharic."
            />

            {!bookmarkedOnly && sentencesReadCount < SENTENCES.length && (
              <button
                className="btn btn-secondary btn-sm read-continue-btn"
                onClick={() => scrollToFirstUnread(SENTENCES)}
              >Continue → (skip to next unread)</button>
            )}
            {bookmarkedOnly && visibleSentences.length === 0 ? (
              <p className="read-empty-state">No bookmarked sentences yet, tap the bookmark icon on any sentence to save it here.</p>
            ) : (
              <div className="sentence-list">
                {visibleSentences.map(s => (
                  <div key={s.id} ref={el => { if (el) cardRefs.current.set(s.id, el); }}>
                    <SentenceCard
                      sentence={s}
                      settings={progress.settings}
                      read={isRead(readingProgress, s.id)}
                      onRead={() => handleMarkRead(s.id)}
                      bookmarked={isBookmarked(readingProgress, s.id)}
                      onToggleBookmark={() => handleToggleBookmark(s.id)}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {tab === 'passages' && (
        <>
          <div className="writing-mode-tabs read-subtabs">
            <button
              className={`writing-mode-tab ${passagesSubTab === 'stories' ? 'active' : ''}`}
              onClick={() => setPassagesSubTab('stories')}
            >Stories ({storiesReadCount}/{STORIES.length})</button>
            <button
              className={`writing-mode-tab ${passagesSubTab === 'dialogues' ? 'active' : ''}`}
              onClick={() => setPassagesSubTab('dialogues')}
            >Dialogues ({dialoguesReadCount}/{DIALOGUES.length})</button>
          </div>

          {passagesSubTab === 'stories' && (
            <section className="read-generate-section">
              <ReadSectionHeader
                tone="generate"
                icon={<Sparkles size={16} strokeWidth={2.25} />}
                title={bookmarkedOnly ? 'Bookmarked stories' : 'Stories'}
                description="Real, existing Amharic children's stories (not AI-generated), reused with attribution from openly-licensed collections. Tap a page to reveal its meaning and hear it read aloud."
              />
              {bookmarkedOnly && visibleStories.length === 0 ? (
                <p className="read-empty-state">No bookmarked stories yet, tap the bookmark icon on any story to save it here.</p>
              ) : (
                <div className="sentence-list">
                  {visibleStories.map(s => (
                    <div key={s.id} ref={el => { if (el) cardRefs.current.set(s.id, el); }}>
                      <StoryCard
                        story={s}
                        settings={progress.settings}
                        read={isRead(readingProgress, s.id)}
                        onRead={() => handleMarkRead(s.id)}
                        bookmarked={isBookmarked(readingProgress, s.id)}
                        onToggleBookmark={() => handleToggleBookmark(s.id)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {passagesSubTab === 'dialogues' && (
            <section className="read-practice-section">
              <ReadSectionHeader
                tone="curated"
                icon={<MessagesSquare size={16} strokeWidth={2.25} />}
                title={bookmarkedOnly ? 'Bookmarked practice dialogues' : 'Practice dialogues'}
                description="Built entirely from the phrases you've already learned in Phrases mode, a curated set that's always safe to read even before you know much spoken Amharic."
              />

              {!bookmarkedOnly && dialoguesReadCount < DIALOGUES.length && (
                <button
                  className="btn btn-secondary btn-sm read-continue-btn"
                  onClick={() => scrollToFirstUnread(DIALOGUES)}
                >Continue → (skip to next unread)</button>
              )}
              {bookmarkedOnly && visibleDialogues.length === 0 ? (
                <p className="read-empty-state">No bookmarked dialogues yet, tap the bookmark icon on any dialogue to save it here.</p>
              ) : (
                <div className="dialogue-list">
                  {visibleDialogues.map(d => (
                    <div key={d.id} ref={el => { if (el) cardRefs.current.set(d.id, el); }}>
                      <DialogueCard
                        dialogue={d}
                        settings={progress.settings}
                        read={isRead(readingProgress, d.id)}
                        onRead={() => handleMarkRead(d.id)}
                        bookmarked={isBookmarked(readingProgress, d.id)}
                        onToggleBookmark={() => handleToggleBookmark(d.id)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
