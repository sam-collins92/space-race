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
