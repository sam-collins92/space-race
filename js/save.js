import { SHIPS } from './race.js';

// SPEC §17. The store is a parameter so tests/tests.html can use a fake one and never touch the real save.
export const SAVE_KEY = 'spacerace.save';

export const STARTER_SHIPS = Object.keys(SHIPS).filter((id) => SHIPS[id].tier === 'starter'); // SPEC §21

// tracks and lastTrack are saved from version 2 on, but only used from Stage 11.
export const freshSave = () => ({
  version: 2,
  pin: null,
  settings: { racesPerDay: 3, speechRate: 0.8 },
  rocket: null,
  briefingSeen: false,
  balance: 0,
  lastInterest: null,
  interestLog: [], // the last payments, newest first
  unlocks: [],
  orbit: [],
  racesToday: { date: null, count: 0 },
  racesPlayed: 0, // finished races
  wins: 0,
  hintsUsed: [], // words whose English he has seen in the current race
  ships: [...STARTER_SHIPS],
  modules: {}, // id → { ship, slot, energy } (js/race.js)
  tracks: ['sternenstrasse'],
  lastTrack: 'sternenstrasse',
  words: {},
});

const starterOnly = (rocket) => (rocket == null || STARTER_SHIPS.includes(rocket) ? rocket : STARTER_SHIPS[0]);

// Everything he has is kept; only what version 1 didn't have yet is added (SPEC §17). Version 1 never counted wins.
export const upgradeV1 = (s) => ({
  ...freshSave(), ...s, version: 2,
  rocket: starterOnly(s.rocket),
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
    if (s && s.words && typeof s.words === 'object') {
      if (s.version === 2) return { ...freshSave(), interestLog: s.lastInterest?.amount ? [s.lastInterest] : [], ...s };
      if (s.version === 1) {
        try { store.setItem(SAVE_KEY + '.v1', raw); } catch {}
        return upgradeV1(s);
      }
    }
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

// SPEC §18: erases Sterntaler, unlocks, ships, orbit items and words. Keeps the PIN and settings, and also the Starter
// ship he flies, the briefing and today's race count, which aren't progress (and a reset must not lift the daily cap).
export const resetProgress = (s) => ({
  ...freshSave(), pin: s.pin, settings: s.settings, rocket: starterOnly(s.rocket), briefingSeen: s.briefingSeen, racesToday: s.racesToday,
});

// SPEC §17: the PIN is stored as a hash, never as plain text.
// shortcut: anyone with the save could still try all 10,000 PINs; it only stops the PIN being read as is. Fine for a parent lock.
export async function hashPin(pin) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('spacerace-pin:' + pin));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
