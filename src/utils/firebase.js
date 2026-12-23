import { initializeApp } from 'firebase/app';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithCredential,
  signInAnonymously, linkWithPopup,
  signOut, onAuthStateChanged,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey:            'AIzaSyAp1t8bisFVxFm6no6u_3VcTG_V0SIj640',
  authDomain:        'amharic-fidel.firebaseapp.com',
  projectId:         'amharic-fidel',
  storageBucket:     'amharic-fidel.firebasestorage.app',
  messagingSenderId: '519826179599',
  appId:             '1:519826179599:web:65f10230cd69500675c57a',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// A "guest" is a real anonymous Firebase user from the moment the app loads —
// every visitor has a permanent, backend-tracked uid. Signing in with Google
// upgrades that same identity in place (see signInWithGoogle below) rather
// than creating a separate account that needs merging later.
export function signInAsGuest() {
  return signInAnonymously(auth);
}

export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider();
  if (auth.currentUser?.isAnonymous) {
    try {
      return await linkWithPopup(auth.currentUser, provider);
    } catch (err) {
      if (err.code === 'auth/credential-already-in-use') {
        // This Google account already has its own history elsewhere, so the
        // link failed. Reuse the credential from the popup the user just
        // completed to sign into that existing account directly, rather
        // than opening a second popup — a programmatic popup like that
        // isn't a direct user gesture, so mobile browsers often block it
        // and silently fall back to a full-page redirect instead.
        const credential = GoogleAuthProvider.credentialFromError(err);
        if (credential) return signInWithCredential(auth, credential);
      }
      throw err;
    }
  }
  return signInWithPopup(auth, provider);
}

export function signOutUser() {
  return signOut(auth);
}

export function onAuthChange(callback) {
  return onAuthStateChanged(auth, callback);
}

// ── API helper ────────────────────────────────────────────────────────────────
const API = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

async function apiFetch(path, options = {}) {
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

// ── User ──────────────────────────────────────────────────────────────────────
export const ADMIN_EMAIL = 'ethansun2018@gmail.com';

export function upsertUserDoc() {
  return apiFetch('/users/me', { method: 'POST' });
}

export function loadAllUsersWithProgress() {
  return apiFetch('/users/all');
}

// Feature usage (see src/utils/activity.js). The server needs a uid to count
// against, so on first load (before the guest sign-in finishes) this waits
// briefly for one instead of dropping the event.
function waitForUser(ms = 15000) {
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  return new Promise(resolve => {
    const timer = setTimeout(() => { unsub(); resolve(null); }, ms);
    const unsub = onAuthStateChanged(auth, u => {
      if (u) { clearTimeout(timer); unsub(); resolve(u); }
    });
  });
}
export async function trackActivityInCloud(language, feature) {
  if (!(await waitForUser())) return;
  return apiFetch('/activity', { method: 'POST', body: JSON.stringify({ language, feature }) });
}
export const loadActivitySummary = () => apiFetch('/activity/summary');

// ── Feedback ────────────────────────────────────────────────────────────────────
export const submitFeedback  = (message) => apiFetch('/feedback', { method: 'POST', body: JSON.stringify({ message }) });
export const loadAllFeedback = ()        => apiFetch('/feedback/all');

// ── Progress ──────────────────────────────────────────────────────────────────
// uid is never passed explicitly — the server derives it from the verified
// auth token, so every call here always acts on whoever's currently signed
// in (guest or not).
export const loadMainProgressFromCloud   = ()     => apiFetch('/progress');
export const saveMainProgressToCloud     = (data) => apiFetch('/progress', { method: 'PUT', body: JSON.stringify(data) });
export const deleteMainProgressFromCloud = ()     => apiFetch('/progress', { method: 'DELETE' });

export const loadPhraseProgressFromCloud = ()     => apiFetch('/phrase-progress');
export const savePhraseProgressToCloud   = (data) => apiFetch('/phrase-progress', { method: 'PUT', body: JSON.stringify(data) });

export const loadNumberProgressFromCloud  = ()     => apiFetch('/number-progress');
export const saveNumberProgressToCloud    = (data) => apiFetch('/number-progress',  { method: 'PUT', body: JSON.stringify(data) });

export const loadWritingProgressFromCloud = ()     => apiFetch('/writing-progress');
export const saveWritingProgressFromCloud = (data) => apiFetch('/writing-progress', { method: 'PUT', body: JSON.stringify(data) });

export const loadReadingProgressFromCloud = ()     => apiFetch('/reading-progress');
export const saveReadingProgressFromCloud = (data) => apiFetch('/reading-progress', { method: 'PUT', body: JSON.stringify(data) });

// ── Live-generated Read-mode sentences ───────────────────────────────────────
// generateSentence() has real per-call cost (LLM + TTS) and is rate-limited
// server-side; the rest are plain per-user CRUD for ones the user chose to save.
// `recentTexts`: sentences already shown this session, so the server can
// tell Gemini not to repeat them (see server/lib/gemini.js).
export const generateSentence            = (recentTexts = []) => apiFetch('/generated-sentences/generate', { method: 'POST', body: JSON.stringify({ recentTexts }) });
export const saveGeneratedSentence       = (s)   => apiFetch('/generated-sentences', { method: 'POST', body: JSON.stringify(s) });
export const loadSavedGeneratedSentences = ()    => apiFetch('/generated-sentences');
export const deleteSavedGeneratedSentence = (id) => apiFetch(`/generated-sentences/${id}`, { method: 'DELETE' });
export const fetchGeneratedAudio         = (id)  => apiFetch(`/generated-sentences/${id}/audio`, { method: 'POST' });
// Per-word audio for a generated sentence — takes raw text (not a saved
// sentence id) so it works for the ephemeral, not-yet-saved preview too.
export const fetchGeneratedWordAudio     = (text) => apiFetch('/generated-sentences/word-audio', { method: 'POST', body: JSON.stringify({ text }) });
