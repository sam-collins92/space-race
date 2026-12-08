// SPEC §4 race rules and §15 rocket rules. Pure functions, so tests/tests.html can check them.
import { shuffle } from './engine.js';

// Catch-up rule (SPEC §4): starting values, to be tuned after testing.
export const RIVAL_P = 0.7;
export const RIVAL_P_AHEAD = 0.5; // rival 2+ steps ahead of him
export const RIVAL_P_BEHIND = 0.85; // rival 2+ steps behind him
export const CATCH_UP_GAP = 2;

// Economy (SPEC §8): starting values, to be tuned after testing.
export const SPEAK_REWARD = 1; // Sterntaler per Funkspruch recording

export function rivalP(rival, me) {
  if (rival - me >= CATCH_UP_GAP) return RIVAL_P_AHEAD;
  if (me - rival >= CATCH_UP_GAP) return RIVAL_P_BEHIND;
  return RIVAL_P;
}

// 1, 2 or 3. Ties go to the player.
export const place = (me, rivals) => 1 + rivals.filter((r) => r > me).length;

// SPEC §3 daily cap. limit null = Unlimited (the parent setting arrives in Stage 7).
export function canRace(racesToday, limit, today) {
  return limit == null || racesToday.date !== today || racesToday.count < limit;
}

export function countRace(racesToday, today) {
  return { date: today, count: racesToday.date === today ? racesToday.count + 1 : 1 };
}

// His pick if it still exists, else rocket-1, else the first code-drawn rocket.
export function myRocket(saved, drawings, code) {
  return [...drawings, ...code].includes(saved) ? saved : drawings[0] || code[0];
}

// 2 other rockets, random from his drawings first, code-drawn ones filling any gap.
export function pickRivals(mine, drawings, code) {
  return [...shuffle(drawings.filter((r) => r !== mine)), ...code.filter((r) => r !== mine)].slice(0, 2);
}
