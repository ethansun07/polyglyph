import { useState, useEffect, useRef } from 'react';
import {
  Home, BookOpen, HelpCircle, PenLine, MessagesSquare, ScrollText,
  Grid3x3, Settings as SettingsIcon, Wrench, Lock, MoreHorizontal, X, Flame,
  Languages, Check,
} from 'lucide-react';
import { loadProgress, saveProgress, updateStreak, resetProgress } from './utils/progress.js';
import { resetWritingProgress } from './utils/writingProgress.js';
import { resetPhraseProgress } from './utils/phraseProgress.js';
import { resetNumberProgress } from './utils/numberProgress.js';
import { resetReadingProgress } from './utils/readingProgress.js';
import {
  auth, onAuthChange, signInAsGuest,
  loadMainProgressFromCloud, saveMainProgressToCloud,
  upsertUserDoc, ADMIN_EMAIL,
} from './utils/firebase.js';
import AuthButton from './components/AuthButton.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Dashboard from './components/Dashboard.jsx';
import LearnMode from './components/LearnMode.jsx';
import QuizMode from './components/QuizMode.jsx';
import FullChart from './components/FullChart.jsx';
import Settings from './components/Settings.jsx';
import WritingPractice from './components/WritingPractice.jsx';
import CommonPhrases from './components/CommonPhrases.jsx';
import EthiopicNumbers from './components/EthiopicNumbers.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import WordReadingExercise from './components/WordReadingExercise.jsx';
import LessonMode from './components/LessonMode.jsx';
import LanguagePicker from './components/LanguagePicker.jsx';
import SentenceReader from './components/SentenceReader.jsx';
import { LEVEL_WORDS } from './data/levelWords.js';
import { getHighestUnlockedLevel, isLevel7Mastered, isReadModeUnlocked, getLangHighestField } from './utils/progress.js';
import { SCRIPTS, DEFAULT_LANGUAGE, getScript } from './data/scripts.js';
import { SITE_NAME } from './config/site.js';
import { hasChosenDialect } from './utils/dialect.js';
import VowelLesson from './components/VowelLesson.jsx';
import ReadPlaceholder from './components/ReadPlaceholder.jsx';
import ArabicNumbers from './components/ArabicNumbers.jsx';
import { useTrackActivity } from './utils/activity.js';

// Levels 1-6 finish their word drill when the next level unlocks. Level 7 has
// no level 8 to unlock, so it's eligible once level 7 mastery itself is hit —
// Amharic-only (isLevel7Mastered is hardcoded to Amharic's content, and no
// other script has word-drill content past its own last level anyway).
function isDrillEligible(level, highestUnlocked, progress, language) {
  const finalLevel = getScript(language).LEVELS.length;
  return level < highestUnlocked || (language === 'amharic' && level === finalLevel && isLevel7Mastered(progress));
}

const NAV_PRIMARY = [
  { id: 'dashboard', label: 'Home',  icon: Home },
  { id: 'learn',     label: 'Learn', icon: BookOpen },
  { id: 'quiz',      label: 'Quiz',  icon: HelpCircle },
  { id: 'write',     label: 'Write', icon: PenLine },
];

// Numbers deliberately has icon: null — it renders the actual Ethiopic
// numeral glyph '፩' instead of a generic icon, since that glyph is the real
// content this tab teaches, not decoration.
const NAV_MORE = [
  { id: 'phrases',  label: 'Phrases',  icon: MessagesSquare },
  { id: 'read',     label: 'Read',     icon: ScrollText },
  { id: 'numbers',  label: 'Numbers',  icon: null },
  { id: 'chart',    label: 'Chart',    icon: Grid3x3 },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [learnLevel, setLearnLevel] = useState(null);
  const [quizLevel, setQuizLevel] = useState(null);
  // Streak is deliberately NOT computed here — doing so from local-only data
  // before we know the real auth state let a stale/empty local cache race
  // against onAuthChange's cloud-merged (correct) streak and sometimes win,
  // freezing the count. onAuthChange below is the single source of truth.
  const [progress, setProgress] = useState(() => loadProgress());
  const activeLanguage = progress.settings?.activeLanguage || DEFAULT_LANGUAGE;
  const [user, setUser] = useState(null);
  const [wordDrillLevel, setWordDrillLevel]     = useState(null);
  const [wordDrillScope, setWordDrillScope]     = useState('level');
  const [wordDrillLanguage, setWordDrillLanguage] = useState(DEFAULT_LANGUAGE);
  const [lessonLevel, setLessonLevel]           = useState(null);
  const [vowelLessonId, setVowelLessonId]       = useState(null);
  const [writeInitialMode, setWriteInitialMode] = useState(null);
  const [phrasesInitialMode, setPhrasesInitialMode] = useState(null);
  // Feature usage for the admin page: each page opened, plus Read Practice
  // drills (which open over the dashboard). Sub-tabs are counted inside
  // their own components.
  useTrackActivity(page === 'admin' ? null : page, activeLanguage);
  useTrackActivity(wordDrillLevel && page === 'dashboard' ? 'wordread' : null, wordDrillLanguage);
  // Per-language "highest level last render" tracking, so leveling up in
  // Arabic can trigger its own word-drill popup independently of Amharic's —
  // lazily populated per language on first use rather than eagerly computing
  // for every registered script up front.
  const prevHighestLevelByLang = useRef({});
  function getPrevHighest(language, forProgress) {
    if (!(language in prevHighestLevelByLang.current)) {
      prevHighestLevelByLang.current[language] = getHighestUnlockedLevel(forProgress, language);
    }
    return prevHighestLevelByLang.current[language];
  }
  const pendingDrillLevel    = useRef(null);
  const pendingDrillLanguage = useRef(DEFAULT_LANGUAGE);
  // Tracks the previously signed-in uid (or null), so we can tell a real
  // sign-out or a direct switch to a different account (clear everything —
  // this device's cache must not keep re-attaching one account's history to
  // whichever account is active next) apart from the very first load of a
  // guest who's never signed in.
  const prevUid = useRef(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [showLanguagePicker, setShowLanguagePicker] = useState(false);
  const [dialectPromptFor, setDialectPromptFor] = useState(null);

  function setLanguage(lang) {
    const changed = lang !== activeLanguage;
    // First switch to a script with dialects (Arabic) by someone who never saw
    // the first-visit picker: ask the dialect question once, here
    if (changed && !showLanguagePicker && (getScript(lang).PHRASE_SET?.dialects?.length || 0) > 1 && !hasChosenDialect()) {
      setDialectPromptFor(lang);
    }
    handleProgressUpdate({ ...progress, settings: { ...progress.settings, activeLanguage: lang } });
    setLangMenuOpen(false);
    setShowLanguagePicker(false);
    // Whatever page was open (a lesson, a quiz on Level 4, a row drill...)
    // belonged to the old script, so start the new one from Home. Re-picking
    // the same language leaves you where you are.
    if (changed) {
      setMoreOpen(false);
      navigate('dashboard');
    }
  }

  function showToast(message) {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }

  // Auth state + cloud sync. Every visitor — guest or not — has a real,
  // permanent Firebase uid: guests are signed in anonymously the instant no
  // session exists, and progress always syncs through that uid. There's no
  // separate "local guest data" to merge in anymore, which is what used to
  // let one account's history leak onto another (see the cross-account data
  // leak incident this replaced).
  useEffect(() => {
    return onAuthChange(async firebaseUser => {
      if (!firebaseUser) {
        // No session at all (very first load, or just signed out) — bootstrap
        // a fresh anonymous identity. The next firing of this callback (with
        // that anonymous user) does the actual sync.
        signInAsGuest().catch(() => {});
        return;
      }

      if (prevUid.current && prevUid.current !== firebaseUser.uid) {
        // Switched to a different identity (sign-out then in, or a direct
        // switch) — this device's cache belongs to whichever account was
        // active before. Clear it so it can't attach to the new one.
        resetProgress();
        resetWritingProgress();
        resetPhraseProgress();
        resetNumberProgress();
        resetReadingProgress();
      }
      prevUid.current = firebaseUser.uid;
      setUser(firebaseUser);
      upsertUserDoc();

      let cloud = null;
      try {
        cloud = await loadMainProgressFromCloud();
      } catch {
        // backend unreachable — fall back to whatever's cached locally
      }
      // The signed-in identity can change while the fetch above was in
      // flight. If so, this stale response is for the WRONG account —
      // applying it would leak one user's progress onto another's.
      if (auth.currentUser?.uid !== firebaseUser.uid) return;
      // The cloud only stores some settings (audio); others live only in this
      // device's cache (activeLanguage, extendedChars). Taking cloud.settings
      // wholesale wiped those on every load, so a chosen script was forgotten
      // on refresh. Keep the local ones, letting the cloud win where it has a
      // value. (An account switch already cleared the local cache above.)
      const local = loadProgress();
      const loaded = updateStreak(cloud
        ? { ...cloud, settings: { ...(local.settings || {}), ...(cloud.settings || {}) } }
        : local);
      setProgress(loaded);
      saveProgress(loaded);
      prevHighestLevelByLang.current = {}; // recomputed lazily per language as needed

      // Show the first-run script picker only for a genuinely fresh
      // account: no language explicitly chosen yet (locally — the cloud
      // endpoint doesn't round-trip `activeLanguage` yet, see STATE.md) AND
      // zero existing Amharic progress signals. A returning pre-Arabic user
      // also has no `activeLanguage` set, but real progress rules them out;
      // an actually-new guest has neither.
      const hasAnyProgress = Object.keys(loaded.chars || {}).length > 0
        || (loaded.highestUnlockedLevel || 1) > 1
        || !!loaded.phraseTestPassed;
      if (!loaded.settings?.activeLanguage && !hasAnyProgress) {
        setShowLanguagePicker(true);
      }
    });
  }, []);

  // Amharic keeps its original literal key (existing users' localStorage
  // already has it); every other language gets its own derived key so
  // drill-seen tracking never collides across scripts.
  function drillSeenKey(language) {
    return language === 'amharic' ? 'amharic_word_drills_seen' : `${language}_word_drills_seen`;
  }

  function getSeenDrills(language) {
    try { return JSON.parse(localStorage.getItem(drillSeenKey(language)) || '[]'); }
    catch { return []; }
  }

  function markDrillSeen(level, language) {
    const seen = getSeenDrills(language);
    if (!seen.includes(level)) {
      localStorage.setItem(drillSeenKey(language), JSON.stringify([...seen, level]));
    }
  }

  function handleProgressUpdate(newProgress) {
    const language = newProgress.settings?.activeLanguage || DEFAULT_LANGUAGE;
    const highestField = getLangHighestField(language);
    const newHighest = getHighestUnlockedLevel(newProgress, language);

    // Persist the high water mark so levels never lock back down
    const toSave = newHighest > (newProgress[highestField] || 1)
      ? { ...newProgress, [highestField]: newHighest }
      : newProgress;

    setProgress(toSave);
    saveProgress(toSave); // local cache, for a fast initial render on reload
    saveMainProgressToCloud(toSave).catch(() => {});

    // Only scripts with word-drill content at all need the rest of this —
    // right now that's Amharic (full) and Arabic (Levels 2-3 starter batch,
    // see arabicLevelWords.js).
    const levelWords = getScript(language).LEVEL_WORDS;
    if (!levelWords) return;

    const prevHighest = getPrevHighest(language, progress);

    // Levels 1-6 finish their drill when the next level unlocks. Level 7 has
    // no level 8 to unlock, so Amharic triggers it off level 7 mastery
    // itself instead — no other script's word-drill content reaches its
    // final level yet, so this branch stays Amharic-only.
    const justFinishedLevel = newHighest > prevHighest
      ? prevHighest
      : (language === 'amharic' && !isLevel7Mastered(progress) && isLevel7Mastered(newProgress)) ? 7 : null;

    if (justFinishedLevel && levelWords[justFinishedLevel]) {
      const seen = getSeenDrills(language);
      if (!seen.includes(justFinishedLevel)) {
        markDrillSeen(justFinishedLevel, language);
        if (page === 'dashboard') {
          setWordDrillLevel(justFinishedLevel);
          setWordDrillLanguage(language);
        } else {
          pendingDrillLevel.current = justFinishedLevel;
          pendingDrillLanguage.current = language;
        }
      }
    }
    prevHighestLevelByLang.current[language] = newHighest;
  }

  // Called from Dashboard level cards
  function handleLevelAction(action, levelNum) {
    if (action === 'learn') {
      setLearnLevel(levelNum);
      setPage('learn');
    } else if (action === 'quiz') {
      setQuizLevel(levelNum);
      setPage('quiz');
    } else if (action === 'read') {
      setWordDrillLevel(levelNum);
      setWordDrillLanguage(activeLanguage);
    } else if (action === 'lesson') {
      setLessonLevel(levelNum);
      setPage('lesson');
    } else if (action === 'vowels') {
      // levelNum is a VOWEL_LESSONS id here, not a number
      setVowelLessonId(levelNum);
      setPage('vowels');
    }
  }

  function navigate(newPage, initialMode = null) {
    window.scrollTo(0, 0);
    if (newPage !== 'learn')   setLearnLevel(null);
    if (newPage !== 'quiz')    setQuizLevel(null);
    if (newPage !== 'lesson')  setLessonLevel(null);
    setPage(newPage);

    if (newPage === 'write')   setWriteInitialMode(initialMode);
    if (newPage === 'phrases') setPhrasesInitialMode(initialMode);
    if (newPage === 'wordread') {
      const levelWords = getScript(activeLanguage).LEVEL_WORDS || {};
      const highestUnlocked = getHighestUnlockedLevel(progress, activeLanguage);
      setPage('dashboard');
      if (initialMode === 'all') {
        // Quick Start: jump straight into an all-levels drill covering every unlocked level.
        const lvl = Object.keys(levelWords).map(Number).filter(l => isDrillEligible(l, highestUnlocked, progress, activeLanguage)).pop();
        if (lvl) { setWordDrillLevel(lvl); setWordDrillScope('all'); setWordDrillLanguage(activeLanguage); }
        else showToast(<><BookOpen size={16} strokeWidth={2.25} /> Finish Level 1 to unlock Read Practice</>);
        return;
      }
      const seenDrills = getSeenDrills(activeLanguage);
      const lvl = Object.keys(levelWords).map(Number).find(l => isDrillEligible(l, highestUnlocked, progress, activeLanguage) && !seenDrills.includes(l));
      if (lvl) { setWordDrillLevel(lvl); setWordDrillScope('level'); setWordDrillLanguage(activeLanguage); }
      else showToast(<><BookOpen size={16} strokeWidth={2.25} /> Finish a level to unlock its Read Practice drill</>);
      return;
    }

    if (newPage === 'dashboard') {
      if (pendingDrillLevel.current) {
        setWordDrillLevel(pendingDrillLevel.current);
        setWordDrillLanguage(pendingDrillLanguage.current);
        pendingDrillLevel.current = null;
      }
    } else if (wordDrillLevel) {
      // Navigating away mid-drill — preserve it for when user returns to dashboard
      pendingDrillLevel.current = wordDrillLevel;
      pendingDrillLanguage.current = wordDrillLanguage;
      setWordDrillLevel(null);
    }
  }

  function navigateAndCloseMore(newPage, initialMode = null) {
    navigate(newPage, initialMode);
    setMoreOpen(false);
  }

  function renderPage() {
    switch (page) {
      case 'dashboard':
        return (
          <Dashboard
            progress={progress}
            onNavigate={navigate}
            onLevelAction={handleLevelAction}
            language={activeLanguage}
          />
        );
      case 'learn':
        return (
          <LearnMode
            key={`${activeLanguage}-${learnLevel}`}
            progress={progress}
            onProgressUpdate={handleProgressUpdate}
            initialLevel={learnLevel}
            language={activeLanguage}
          />
        );
      case 'quiz':
        return (
          <QuizMode
            key={`${activeLanguage}-${quizLevel}`}
            progress={progress}
            onProgressUpdate={handleProgressUpdate}
            initialLevel={quizLevel}
            onDone={() => navigate('dashboard')}
            language={activeLanguage}
          />
        );
      case 'lesson':
        return (
          <LessonMode
            key={`${activeLanguage}-${lessonLevel}`}
            level={lessonLevel}
            progress={progress}
            onProgressUpdate={handleProgressUpdate}
            onDone={() => navigate('dashboard')}
            language={activeLanguage}
          />
        );
      case 'vowels':
        // Arabic-only content: if the language is switched mid-lesson, fall
        // back to the dashboard rather than showing Arabic under Amharic.
        if (activeLanguage !== 'arabic') return <Dashboard progress={progress} onNavigate={navigate} onLevelAction={handleLevelAction} language={activeLanguage} />;
        return (
          <VowelLesson
            key={vowelLessonId}
            lessonId={vowelLessonId}
            progress={progress}
            onProgressUpdate={handleProgressUpdate}
            onDone={() => navigate('dashboard')}
          />
        );
      case 'read':
        // Reading content is Amharic-only so far; other scripts get their own
        // locked / coming-soon screen instead of Amharic passages
        return getScript(activeLanguage).hasReadContent === false
          ? <ReadPlaceholder progress={progress} language={activeLanguage} />
          : <SentenceReader progress={progress} />;
      case 'write':
        return <WritingPractice key={`${activeLanguage}-${writeInitialMode}`} progress={progress} initialMode={writeInitialMode || 'copy'} language={activeLanguage} />;
      case 'phrases':
        // One shared page for every script; its content comes from the
        // script's PHRASE_SET in scripts.js.
        return <CommonPhrases key={`${activeLanguage}-${phrasesInitialMode}`} progress={progress} initialMode={phrasesInitialMode || 'browse'} onProgressUpdate={handleProgressUpdate} language={activeLanguage} />;
      case 'numbers':
        // Each script's own numerals: Ethiopic (፩ ፪ …) or Arabic (١ ٢ …)
        return activeLanguage === 'arabic'
          ? <ArabicNumbers settings={progress.settings} />
          : <EthiopicNumbers settings={progress.settings} />;
      case 'chart':
        return <FullChart progress={progress} language={activeLanguage} />;
      case 'settings':
        return (
          <Settings
            progress={progress}
            onProgressUpdate={handleProgressUpdate}
            user={user}
          />
        );
      case 'admin':
        return <AdminDashboard />;
      default:
        return <Dashboard progress={progress} onNavigate={navigate} onLevelAction={handleLevelAction} language={activeLanguage} />;
    }
  }

  const streak = progress.streak?.count || 0;
  const readUnlocked = isReadModeUnlocked(progress, activeLanguage);
  const isMoreActive = NAV_MORE.some(item => item.id === page) || page === 'admin';

  // Renders a NAV_MORE item. Shared by the always-in-DOM copy that CSS
  // reveals on wide screens (so desktop shows the full old-style bar with
  // no "More" button needed) and the mobile "More" sheet copy.
  function renderNavMoreItem(item, extraClass, onClick) {
    const isReadLocked = item.id === 'read' && !readUnlocked;
    const NavIcon = item.icon;
    return (
      <button
        key={item.id}
        className={`nav-item ${extraClass} ${page === item.id ? 'nav-active' : ''} ${isReadLocked ? 'nav-locked' : ''}`}
        onClick={onClick}
      >
        <span className="nav-icon-wrap">
          <span className="nav-icon">
            {isReadLocked
              ? <Lock size={20} strokeWidth={2.25} />
              : item.id === 'numbers'
                ? <span className="nav-icon-glyph">{activeLanguage === 'arabic' ? '١' : '፩'}</span>
                : <NavIcon size={20} strokeWidth={2.25} />}
          </span>
        </span>
        <span className="nav-label">{item.label}</span>
      </button>
    );
  }

  return (
    <div className={`app lang-${activeLanguage}`}>
      {toast && <div className="toast">{toast}</div>}
      {showLanguagePicker && <LanguagePicker onSelect={setLanguage} />}
      {dialectPromptFor && !showLanguagePicker && (
        <LanguagePicker startWithDialectFor={SCRIPTS[dialectPromptFor]} onSelect={() => setDialectPromptFor(null)} />
      )}

      {/* ── Header ── */}
      <header className="app-header">
        <div className="header-brand">
          <span className="header-flag">{SCRIPTS[activeLanguage]?.flag}</span>
          <span className="header-title">{SITE_NAME}</span>
        </div>
        <div className="header-right">
          {streak > 0 && (
            <div className="header-streak">
              <Flame size={15} strokeWidth={2.25} /> {streak}
            </div>
          )}
          <div className="header-lang">
            <button
              className="header-lang-btn"
              onClick={() => setLangMenuOpen(v => !v)}
              aria-haspopup="true"
              aria-expanded={langMenuOpen}
            >
              <Languages size={14} strokeWidth={2.25} />
              {SCRIPTS[activeLanguage]?.shortLabel || activeLanguage}
            </button>
            {langMenuOpen && (
              <>
                <div className="header-lang-scrim" onClick={() => setLangMenuOpen(false)} />
                <div className="header-lang-menu">
                  {Object.values(SCRIPTS).map(s => (
                    <button
                      key={s.id}
                      className={`header-lang-menu-item ${activeLanguage === s.id ? 'active' : ''}`}
                      onClick={() => setLanguage(s.id)}
                    >
                      <span>{s.label}</span>
                      {s.beta && <span className="pill-soon">beta</span>}
                      {activeLanguage === s.id && <Check size={14} strokeWidth={2.5} />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <AuthButton user={user} />
        </div>
      </header>

      {/* ── Nav bar ──
          Mobile: NAV_PRIMARY + a "More" button opening the sheet below.
          Desktop (see .nav-item-overflow / .nav-more-btn in App.css): all
          9 items show directly in the bar, old-style, and the More button
          and sheet are simply never revealed. */}
      <nav className="app-nav">
        {NAV_PRIMARY.map(item => {
          const NavIcon = item.icon;
          return (
            <button
              key={item.id}
              className={`nav-item ${page === item.id ? 'nav-active' : ''}`}
              onClick={() => navigate(item.id)}
            >
              <span className="nav-icon-wrap">
                <span className="nav-icon"><NavIcon size={20} strokeWidth={2.25} /></span>
              </span>
              <span className="nav-label">{item.label}</span>
            </button>
          );
        })}
        {NAV_MORE.map(item => renderNavMoreItem(item, 'nav-item-overflow', () => navigate(item.id)))}
        {user?.email === ADMIN_EMAIL && (
          <button
            className="nav-item nav-item-overflow nav-item-overflow-admin"
            onClick={() => navigate('admin')}
          >
            <span className="nav-icon-wrap">
              <span className="nav-icon"><Wrench size={20} strokeWidth={2.25} /></span>
            </span>
            <span className="nav-label">Admin</span>
          </button>
        )}
        <button
          className={`nav-item nav-more-btn ${isMoreActive ? 'nav-active' : ''}`}
          onClick={() => setMoreOpen(true)}
        >
          <span className="nav-icon-wrap">
            <span className="nav-icon"><MoreHorizontal size={20} strokeWidth={2.25} /></span>
          </span>
          <span className="nav-label">More</span>
        </button>
      </nav>

      {moreOpen && (
        <div className="nav-sheet-overlay" onClick={e => e.target === e.currentTarget && setMoreOpen(false)}>
          <div className="nav-sheet">
            <div className="nav-sheet-header">
              <span className="nav-sheet-title">More</span>
              <button className="nav-sheet-close" onClick={() => setMoreOpen(false)}>
                <X size={20} strokeWidth={2.25} />
              </button>
            </div>
            <div className="nav-sheet-grid">
              {NAV_MORE.map(item => renderNavMoreItem(item, 'nav-sheet-item', () => navigateAndCloseMore(item.id)))}
              {user?.email === ADMIN_EMAIL && (
                <button
                  className={`nav-item nav-sheet-item ${page === 'admin' ? 'nav-active' : ''}`}
                  onClick={() => navigateAndCloseMore('admin')}
                >
                  <span className="nav-icon-wrap">
                    <span className="nav-icon"><Wrench size={20} strokeWidth={2.25} /></span>
                  </span>
                  <span className="nav-label">Admin</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Page content ── */}
      <main className="app-main">
        <ErrorBoundary key={page}>
          {renderPage()}
        </ErrorBoundary>
      </main>

      {/* ── Word reading drill modal — only on dashboard, never mid-lesson/quiz ── */}
      {wordDrillLevel && getScript(wordDrillLanguage).LEVEL_WORDS?.[wordDrillLevel] && page === 'dashboard' && (
        <WordReadingExercise
          level={wordDrillLevel}
          words={getScript(wordDrillLanguage).LEVEL_WORDS[wordDrillLevel]}
          allWords={Object.entries(getScript(wordDrillLanguage).LEVEL_WORDS)
            .filter(([l]) => Number(l) <= getHighestUnlockedLevel(progress, wordDrillLanguage))
            .flatMap(([, ws]) => ws)}
          audioEnabled={progress.settings?.audioEnabled}
          initialScope={wordDrillScope}
          dir={getScript(wordDrillLanguage).dir}
          onClose={() => { setWordDrillLevel(null); setWordDrillScope('level'); }}
        />
      )}
    </div>
  );
}
