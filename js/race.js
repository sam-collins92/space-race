// SPEC §4 race rules and §15 rocket rules. Pure functions, so tests/tests.html can check them.
import { shuffle } from './engine.js';

// Catch-up rule (SPEC §4): starting values, to be tuned after testing.
export const RIVAL_P = 0.7;
export const RIVAL_P_AHEAD = 0.5; // rival 2+ steps ahead of him
export const RIVAL_P_BEHIND = 0.85; // rival 2+ steps behind him
export const CATCH_UP_GAP = 2;

// Economy (SPEC §8): starting values, to be tuned after testing.
export const SPEAK_REWARD = 1; // Sterntaler per Funkspruch recording
export const BOX_FULL_REWARD = 5; // Sterntaler from a mystery box when the orbit is full
export const RACE_PAY = [30, 20, 10]; // Sterntaler for 1st, 2nd, 3rd place
export const INTEREST = 0.1; // of the balance, paid when the day's first race finishes
export const INTEREST_CAP = 50; // most interest in one day
export const PRICES = { 'double-boosters': 150, 'rapid-missile-shooter': 300, 'takeaway-satellite': 500 };

export const FREE_HINTS = 3; // per race (SPEC §11)
export const HINT_PRICE = 1; // Sterntaler per hint after that

// Call when a hint is shown; returns what it cost. Never refused: with an empty bank it's free.
export function payHint(state, word) {
  if (state.hintsUsed.includes(word)) return 0;
  const cost = state.hintsUsed.length < FREE_HINTS ? 0 : Math.min(HINT_PRICE, state.balance);
  state.hintsUsed.push(word);
  state.balance -= cost;
  return cost;
}

export const interestOn = (balance) => Math.min(INTEREST_CAP, Math.floor(balance * INTEREST));

// SPEC §8, at the end of a race. Interest is on the savings he raced in with (so not on the first day),
// once per calendar day; nothing is ever deducted. lastInterest = { date, amount } of the last payment.
export function payRace(state, myPlace, today) {
  let interest = 0;
  if (state.lastInterest?.date !== today) {
    interest = interestOn(state.balance);
    state.lastInterest = { date: today, amount: interest };
  }
  const earned = RACE_PAY[myPlace - 1];
  state.balance += interest + earned;
  return { earned, interest };
}

// False (and nothing changes) if it's already his or he can't afford it, so the balance never goes below 0.
export function buy(state, id) {
  if (state.unlocks.includes(id) || state.balance < PRICES[id]) return false;
  state.balance -= PRICES[id];
  state.unlocks.push(id);
  return true;
}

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

// ---- SPEC §4 "Rivals fire back", §5 items, §6 mystery boxes, §7 the Wreck: starting values, to be tuned after testing ----
export const FIRE_CHANCE = 0.25; // a rival that may warn does so with this chance
export const FIRE_GAP = 3; // riddles that must pass since the last hit before a new warning
export const LAST_HIT = 10; // no hit lands after this riddle
export const ORBIT_MAX = 3;
export const BOX_AT = [3, 7, 11]; // riddles 4, 8 and 12 (counted from 0)
export const CATCH_UP_ITEM = 0.7; // chance of a helpful item type in last or first place
export const WRECK_CHANCE = 0.5;
export const WRECK_AT = [1, 2, 4, 5, 6, 8, 9, 10]; // riddles 2, 3, 5, 6, 7, 9, 10, 11
export const FUEL = 3;

export const BOOSTS = { 'rocket-booster': 1, 'triple-boosters': 3, 'double-boosters': 2 }; // correct answers that move +2
export const BASE_ITEMS = ['rocket-booster', 'triple-boosters', 'asteroid', 'distraction-satellite'];
export const SHOP_ITEMS = ['double-boosters', 'rapid-missile-shooter', 'takeaway-satellite'];

export const itemPool = (unlocks) => [...BASE_ITEMS, ...SHOP_ITEMS.filter((id) => unlocks.includes(id))];

// Last place: 70% a booster; first place: 70% a rival-slowing item; otherwise all equally likely.
export function boxItem(pool, myPlace) {
  const boosts = pool.filter((id) => BOOSTS[id]), slows = pool.filter((id) => !BOOSTS[id]);
  const [good, other] = myPlace === 3 ? [boosts, slows] : myPlace === 1 ? [slows, boosts] : [pool, []];
  const list = other.length && Math.random() >= CATCH_UP_ITEM ? other : good;
  return list[Math.floor(Math.random() * list.length)];
}

// Racers are { dist, skip, boost, warn, fired }. Returns the rivals the item hits (none for a booster).
export function useItem(id, me, rivals) {
  if (BOOSTS[id]) {
    me.boost = BOOSTS[id]; // replaces any active booster, never stacks
    return [];
  }
  const ahead = rivals.filter((r) => r.dist > me.dist).sort((a, b) => a.dist - b.dist);
  const behind = rivals.filter((r) => r.dist <= me.dist).sort((a, b) => b.dist - a.dist);
  const nearest = [...rivals].sort((a, b) => Math.abs(a.dist - me.dist) - Math.abs(b.dist - me.dist))[0];
  const hit = {
    asteroid: [ahead[0] || behind[0]],
    'rapid-missile-shooter': ahead.length ? ahead : [nearest],
    'distraction-satellite': rivals,
    'takeaway-satellite': rivals,
  }[id];
  for (const r of hit) r.skip = (r.skip || 0) + (id === 'takeaway-satellite' ? 2 : 1);
  return hit;
}

// SPEC §4: may this rival start a warning now, with n riddles answered? Its shot lands after riddle n + 1.
export const mayWarn = (rival, me, n, lastHit) =>
  rival.dist < me.dist && !rival.fired && n - lastHit >= FIRE_GAP && n + 1 <= LAST_HIT && Math.random() < FIRE_CHANCE;

// One answered riddle, in order: a warned hit, his move (in full, boosted or not), the Wreck's result,
// the rivals' moves, then perhaps a new warning. The hit comes first so a correct answer always ends with him moving forward.
// pre = his distance after the hit and before his move, so the game can show the two apart.
// race = { racers: [me, rival, rival], n, lastHit }.
export function afterRiddle(race, correct, salvage = false) {
  const [me, ...rivals] = race.racers;
  race.n++;
  const hit = rivals.find((r) => r.warn);
  if (hit) {
    hit.warn = false;
    me.dist = Math.max(0, me.dist - 1);
    race.lastHit = race.n;
  }
  const pre = me.dist;
  const moved = correct ? (me.boost ? 2 : 1) : 0;
  if (correct && me.boost) me.boost--;
  me.dist += moved;
  if (salvage) me.dist = correct ? me.dist + FUEL : Math.max(0, me.dist - 1);
  for (const r of rivals) {
    if (r.skip) r.skip--;
    else if (Math.random() < rivalP(r.dist, me.dist)) r.dist++;
  }
  // A hit always lands one riddle after its warning, so no warning is pending here.
  const warn = shuffle(rivals).find((r) => mayWarn(r, me, race.n, race.lastHit));
  if (warn) warn.warn = warn.fired = true;
  return { moved, pre, hit, warn };
}

// Steps the track shows from start to finish line. It stretches when a racer gets ahead of the 12-riddle pace
// (boosters, Fuel), so every step still shows; it never shrinks, so nobody moves without a reason.
export const trackLen = (prev, dists, left) => Math.max(prev, ...dists.map((d) => d + left));

// SPEC §7: half the races, at one random allowed riddle. Only on a review word without a Funkspruch,
// so a new word still appears twice and keeps its Funkspruch. -1 = no Wreck this race.
export function wreckSlot(ids, progress, speakAt) {
  const ok = WRECK_AT.filter((i) => progress[ids[i]] && !speakAt.has(i));
  return ok.length && Math.random() < WRECK_CHANCE ? ok[Math.floor(Math.random() * ok.length)] : -1;
}

// The harder riddle's word: Box 1–2, most-missed first (ties at random); undefined if there is none.
export const salvageWord = (words, progress) =>
  shuffle(words.filter((w) => progress[w.id] && !progress[w.id].mastered && progress[w.id].box <= 2))
    .sort((a, b) => progress[b.id].timesWrong - progress[a.id].timesWrong)[0];
