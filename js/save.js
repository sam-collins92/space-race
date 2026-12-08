// SPEC §17. The store is a parameter so tests/tests.html can use a fake one and never touch the real save.
export const SAVE_KEY = 'spacerace.save';

export const freshSave = () => ({
  version: 1,
  pin: null,
  settings: { racesPerDay: 3, speechRate: 0.8 },
  rocket: null,
  briefingSeen: false,
  balance: 0,
  lastInterest: null,
  unlocks: [],
  orbit: [],
  racesToday: { date: null, count: 0 },
  racesPlayed: 0,
  words: {},
});

export function loadSave(store = localStorage) {
  let raw;
  try {
    raw = store.getItem(SAVE_KEY);
  } catch {
    return freshSave();
  }
  if (raw == null) return freshSave();
  try {
    const s = JSON.parse(raw);
    // Spreading over freshSave() lets a future version add fields without losing old progress.
    if (s && s.version === 1 && s.words && typeof s.words === 'object') return { ...freshSave(), ...s };
  } catch {}
  // Unreadable: keep a copy before starting fresh, so nothing is silently destroyed.
  try { store.setItem(SAVE_KEY + '.broken', raw); } catch {}
  return freshSave();
}

export function writeSave(state, store = localStorage) {
  try {
    store.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

// SPEC §18: erases Sterntaler, unlocks, orbit items and words. Keeps the PIN and settings, and also his rocket,
// the briefing and today's race count, which aren't progress (and a reset must not lift the daily cap).
export const resetProgress = (s) => ({
  ...freshSave(), pin: s.pin, settings: s.settings, rocket: s.rocket, briefingSeen: s.briefingSeen, racesToday: s.racesToday,
});

// SPEC §17: the PIN is stored as a hash, never as plain text.
// shortcut: anyone with the save could still try all 10,000 PINs; it only stops the PIN being read as is. Fine for a parent lock.
export async function hashPin(pin) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('spacerace-pin:' + pin));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
