import { useEffect } from 'react';
import { trackActivityInCloud } from './firebase.js';

// Feature-usage counting for the admin page. Each call counts one "open" of a
// feature for the current user, script and day (see the activity table in
// db/schema.sql). Fire-and-forget: a failure never affects the app.
// The same feature fired again within a few seconds (re-renders, bouncing
// between tabs) counts once.
const DEDUPE_MS = 5000;
const lastSent = new Map();

export function trackActivity(feature, language) {
  if (!feature || !language) return;
  const key = `${language}|${feature}`;
  const now = Date.now();
  if (now - (lastSent.get(key) || 0) < DEDUPE_MS) return;
  lastSent.set(key, now);
  trackActivityInCloud(language, feature).catch(() => {});
}

/** Counts `feature` whenever it (or the script) changes. Pass null to skip. */
export function useTrackActivity(feature, language) {
  useEffect(() => { trackActivity(feature, language); }, [feature, language]);
}
