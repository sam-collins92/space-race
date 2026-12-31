// SPEC §4 race rules and §15 rocket rules. Pure functions, so tests/tests.html can check them.
import { shuffle, RACE_LEN } from './engine.js';

// Catch-up rule (SPEC §4, §21): added to the rivals' base chance (TIERS below). Starting values, to be tuned after testing.
export const RIVAL_AHEAD = -0.2; // rival 2+ steps ahead of him
export const RIVAL_BEHIND = 0.15; // rival 2+ steps behind him
export const CATCH_UP_GAP = 2;

// Rivals fire back, orbit, mystery boxes and the Wreck (SPEC §4–7): starting values, to be tuned after testing.
export const FIRE_CHANCE = 0.25; // a rival that may warn does so with this chance
export const FIRE_GAP = 3; // riddles that must pass since the last hit before a new warning
export const LAST_HIT = 10; // no hit lands after this riddle
export const HIT_LOSS = 1; // steps he drops back when hit
export const ORBIT_MAX = 3;
export const BOX_AT = [3, 7, 11]; // riddles 4, 8 and 12 (counted from 0)
export const CATCH_UP_ITEM = 0.7; // chance of a helpful item type in last or first place
export const WRECK_CHANCE = 0.5;
export const WRECK_AT = [1, 2, 4, 5, 6, 8, 9, 10]; // riddles 2, 3, 5, 6, 7, 9, 10, 11
export const FUEL = 3; // steps of the Fuel boost
export const WRECK_LOSS = 1; // steps lost by a wrong salvage answer

// Economy (SPEC §8): starting values, to be tuned after testing.
export const SPEAK_REWARD = 1; // Sterntaler per Funkspruch recording
export const BOX_FULL_REWARD = 5; // Sterntaler from a mystery box when the orbit is full
export const PAY_CORRECT = 2; // Sterntaler per correct answer in a finished race
export const PLACE_BONUS = [10, 5, 0]; // on top, for 1st, 2nd, 3rd place; needs at least 1 correct answer
export const INTEREST = 0.1; // of the balance, paid when the day's first race finishes
export const INTEREST_CAP = 50; // most interest in one day
export const INTEREST_SHOWN = 7; // payments listed in the Sternenbank
export const PRICES = { 'double-boosters': 150, 'rapid-missile-shooter': 300, 'takeaway-satellite': 500 };

// Ships (SPEC §21): starting values, to be tuned after testing. rivalP = the rivals' base chance to move after a riddle.
export const TIERS = {
  starter: { slots: 1, rivalP: 0.7 },
  advanced: { slots: 2, rivalP: 0.725 },
  elite: { slots: 3, rivalP: 0.75 },
};
// WHICH DRAWING SITS IN WHICH TIER, the owner's choice. price = bought; wins / mastered = earned at that number.
// The first ship is the one he starts with.
export const SHIPS = {
  'rocket-1': { tier: 'starter' },
  'rocket-7': { tier: 'starter' },
  'rocket-8': { tier: 'starter' },
  'rocket-2': { tier: 'advanced', price: 400 },
  'rocket-3': { tier: 'advanced', price: 400 },
  'rocket-4': { tier: 'advanced', wins: 10 },
  'rocket-9': { tier: 'elite', price: 1200 },
  'rocket-5': { tier: 'elite', mastered: 50 },
  'rocket-6': { tier: 'elite', mastered: 100 },
};
export const SELL_BACK = 0.5; // of the price, for a bought ship

// Tracks (SPEC §24): starting values, to be tuned after testing. The first track is open from the start.
// races / perfect / mastered = earned at that number (perfect: perfect races in a row). The rest is the track's one twist: wreckChance and boxAt
// replace the standard WRECK_CHANCE and BOX_AT above; from riddle doubleFrom on, the steps of a correct answer are multiplied by DOUBLE.
export const TRACKS = {
  sternenstrasse: {},
  asteroidenguertel: { races: 10, wreckChance: 1 },
  mondkrater: { perfect: 3, boxAt: [2, 5, 8, 11] }, // riddles 3, 6, 9 and 12 (counted from 0)
  kometenschweif: { mastered: 30, doubleFrom: 10 },
};
export const DOUBLE = 2;

// Modules and energy (SPEC §22–23): starting values, to be tuned after testing. active = needs energy.
export const MODULES = {
  cargo: { price: 150 },
  shield: { price: 200, active: true },
  claw: { price: 200, active: true },
  turbo: { price: 250, active: true },
  radar: { price: 250 },
  laser: { price: 350, active: true },
};
export const CARGO_MAX = 4; // items he can hold with the Cargo bay
export const CLAW_FUEL = 4; // steps of the Fuel boost with the Salvage claw
export const CLAW_LOSS = 0; // steps lost by a wrong salvage answer with it
export const TURBO_EVERY = 3; // correct answers in a row for the extra steps
export const TURBO_STEPS = 1;
export const RADAR_CHANCE = 0.25; // of 2 items in a mystery box
export const ENERGY_MAX = 5; // races per full cell
export const RECHARGE_PRICE = 15;
export const LOW_ENERGY = 1; // races left when the Hangar reminds him and the Space Dock offers a recharge

export const FREE_HINTS = 3; // per race (SPEC §11)
export const HINT_PRICE = 1; // Sterntaler per hint after that

// Call when a hint is shown. Never refused.
export function useHint(state, word) {
  if (!state.hintsUsed.includes(word)) state.hintsUsed.push(word);
}

// What this race's hints have cost so far. Taken off the race's earnings at the end, never off the Sternenbank.
export const hintCost = (state) => Math.max(0, state.hintsUsed.length - FREE_HINTS) * HINT_PRICE;

export const interestOn = (balance) => Math.min(INTEREST_CAP, Math.floor(balance * INTEREST));

// SPEC §8, at the end of a race. Interest is on the savings he raced in with (so not on the first day),
// once per calendar day. lastInterest = { date, amount } of the last payment; interestLog = the last few, newest first.
// The hints lower what the race earns, but never below 0.
export function payRace(state, myPlace, correct, today) {
  let interest = 0;
  if (state.lastInterest?.date !== today) {
    interest = interestOn(state.balance);
    state.lastInterest = { date: today, amount: interest };
    if (interest) state.interestLog = [state.lastInterest, ...state.interestLog].slice(0, INTEREST_SHOWN);
  }
  const bonus = correct ? PLACE_BONUS[myPlace - 1] : 0;
  const hints = hintCost(state);
  const earned = Math.max(0, correct * PAY_CORRECT + bonus - hints);
  state.balance += interest + earned;
  return { earned, bonus, hints, interest };
}

// False (and nothing changes) if it's already his or he can't afford it, so the balance never goes below 0.
export function buy(state, id) {
  if (state.unlocks.includes(id) || state.balance < PRICES[id]) return false;
  state.balance -= PRICES[id];
  state.unlocks.push(id);
  return true;
}

// ---- SPEC §21 ships ----
export function buyShip(state, id) {
  const { price } = SHIPS[id];
  if (!price || state.ships.includes(id) || state.balance < price) return false;
  state.balance -= price;
  state.ships.push(id);
  return true;
}

export const sellPrice = (id) => Math.floor(SHIPS[id].price * SELL_BACK);

// Only a bought ship.
export const canSell = (state, id) => !!SHIPS[id].price && state.ships.includes(id);

export function sellShip(state, id) {
  if (!canSell(state, id)) return false;
  state.balance += sellPrice(id);
  state.ships = state.ships.filter((s) => s !== id);
  state.rocket = myShip(state); // sold the one he was flying: back to the first Starter
  for (const m of Object.values(state.modules)) if (m.ship === id) m.ship = m.slot = null; // back to his module store
  return true;
}

// How far he is towards an earned ship or track; undefined for the others.
function goal(state, { wins, races, perfect, mastered }) {
  if (wins) return { need: wins, have: Math.min(wins, state.wins) };
  if (races) return { need: races, have: Math.min(races, state.racesPlayed) };
  if (perfect) return { need: perfect, have: Math.min(perfect, state.perfectRow) };
  if (mastered) return { need: mastered, have: Math.min(mastered, Object.values(state.words).filter((w) => w.mastered).length) };
}

export const shipGoal = (state, id) => goal(state, SHIPS[id]);
export const trackGoal = (state, id) => goal(state, TRACKS[id]);

function earn(state, all, owned) {
  const fresh = Object.keys(all).filter((id) => {
    const g = goal(state, all[id]);
    return g && g.have >= g.need && !owned.includes(id);
  });
  owned.push(...fresh);
  return fresh;
}

// Call at the end of a race: adds the ships / tracks he has just earned and returns them. Once earned, they stay his.
export const earnShips = (state) => earn(state, SHIPS, state.ships);
export const earnTracks = (state) => earn(state, TRACKS, state.tracks);

// SPEC §24: call once at the end of a race, before earnTracks(). Perfect = every riddle right (the Wreck's too) and 1st place.
// A wrong answer or quitting already sets the count back to 0 during the race (js/main.js).
export function countPerfect(state, correct, myPlace) {
  state.perfectRow = correct === RACE_LEN && myPlace === 1 ? state.perfectRow + 1 : 0;
}

export const boxesOn = (track) => TRACKS[track].boxAt || BOX_AT;

// ---- SPEC §22 modules: state.modules = id → { ship, slot, energy }; ship null = in his module store ----
export function buyModule(state, id) {
  const { price, active } = MODULES[id];
  if (state.modules[id] || state.balance < price) return false;
  state.balance -= price;
  state.modules[id] = { ship: null, slot: null, energy: active ? ENERGY_MAX : null };
  return true;
}

// The id of the module in a slot of the ship he flies, or undefined.
export const inSlot = (state, slot) => Object.keys(state.modules).find((id) => state.modules[id].ship === myShip(state) && state.modules[id].slot === slot);

export function removeModule(state, id) {
  Object.assign(state.modules[id], { ship: null, slot: null });
}

// Into a slot of the ship he flies, from his store, another slot or another ship. What was in the slot goes to his store.
export function fitModule(state, id, slot) {
  const ship = myShip(state);
  if (!state.modules[id] || !(slot >= 0 && slot < TIERS[SHIPS[ship].tier].slots)) return false;
  const old = inSlot(state, slot);
  if (old) removeModule(state, old);
  Object.assign(state.modules[id], { ship, slot });
  return true;
}

const fitted = (state) => Object.keys(state.modules).filter((id) => state.modules[id].ship === myShip(state));

// The modules that work right now: fitted to the ship he flies, and not empty.
export const working = (state) => new Set(fitted(state).filter((id) => !MODULES[id].active || state.modules[id].energy > 0));

// 1 race left, or already empty.
export const needsCharge = (state, id) => !!MODULES[id].active && state.modules[id].energy <= LOW_ENERGY;

// Fitted modules the Hangar reminds him about.
export const lowEnergy = (state) => fitted(state).filter((id) => needsCharge(state, id));

// Call once at the end of each finished race.
export function useEnergy(state) {
  for (const id of fitted(state)) if (state.modules[id].energy > 0) state.modules[id].energy--;
}

export function recharge(state, id) {
  if (!needsCharge(state, id) || state.balance < RECHARGE_PRICE) return false;
  state.balance -= RECHARGE_PRICE;
  state.modules[id].energy = ENERGY_MAX;
  return true;
}

export const orbitMax = (mods) => (mods.has('cargo') ? CARGO_MAX : ORBIT_MAX);

// The ship he flies: his pick if he owns it, else the first Starter.
export const myShip = (state) => (state.ships.includes(state.rocket) ? state.rocket : Object.keys(SHIPS)[0]);

// The picture of a ship: its drawing, or a code-drawn rocket while the drawing is missing (SPEC §15).
export const shipLook = (id, drawings, code) => (drawings.includes(id) ? id : code[(id.split('-')[1] - 1) % code.length]);

// base = the rivals' chance for the tier of the ship he flies.
export function rivalP(rival, me, base) {
  if (rival - me >= CATCH_UP_GAP) return base + RIVAL_AHEAD;
  if (me - rival >= CATCH_UP_GAP) return base + RIVAL_BEHIND;
  return base;
}

// 1, 2 or 3. Ties go to the player.
export const place = (me, rivals) => 1 + rivals.filter((r) => r > me).length;

// SPEC §3 daily cap. limit null = Unlimited.
export function canRace(racesToday, limit, today) {
  return limit == null || racesToday.date !== today || racesToday.count < limit;
}

export function countRace(racesToday, today) {
  return { date: today, count: racesToday.date === today ? racesToday.count + 1 : 1 };
}

// 2 other rockets (owned or not), random from the drawings first, code-drawn ones filling any gap.
export function pickRivals(mine, drawings, code) {
  return [...shuffle(drawings.filter((r) => r !== mine)), ...code.filter((r) => r !== mine)].slice(0, 2);
}

// ---- SPEC §4 "Rivals fire back", §5 items, §6 mystery boxes, §7 the Wreck ----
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

// Opens a mystery box: puts 1 item in his orbit, or 2 with a lucky radar. Each one without room gives Sterntaler instead.
export function openBox(state, myPlace, mods) {
  const items = [];
  let coins = 0;
  for (let n = mods.has('radar') && Math.random() < RADAR_CHANCE ? 2 : 1; n > 0; n--) {
    if (state.orbit.length < orbitMax(mods)) {
      const item = boxItem(itemPool(state.unlocks), myPlace);
      state.orbit.push(item);
      items.push(item);
    } else coins += BOX_FULL_REWARD;
  }
  state.balance += coins;
  return { items, coins };
}

// Racers are { dist, skip, boost, warn, fired }. Returns the rivals the item (or the Laser cannon) hits (none for a booster).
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
    laser: [ahead[0] || nearest],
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
// race = { racers: [me, rival, rival], n, lastHit, streak, rivalP, mods, doubleFrom } (rivalP: see TIERS; mods: see working();
// doubleFrom: see TRACKS, undefined on the other tracks). The Fuel boost is an item, not a step from the answer, so it's never doubled.
// A shot the Shield blocks still counts as a hit for the gap between hits.
export function afterRiddle(race, correct, salvage = false) {
  const [me, ...rivals] = race.racers;
  race.n++;
  race.streak = correct ? race.streak + 1 : 0;
  const hit = rivals.find((r) => r.warn);
  const blocked = !!hit && race.mods.delete('shield'); // it only blocks the first shot of a race
  if (hit) {
    hit.warn = false;
    if (!blocked) me.dist = Math.max(0, me.dist - HIT_LOSS);
    race.lastHit = race.n;
  }
  const pre = me.dist;
  const boosted = correct && me.boost > 0;
  const turbo = correct && race.mods.has('turbo') && race.streak % TURBO_EVERY === 0;
  const moved = (correct + boosted + turbo * TURBO_STEPS) * (race.n >= race.doubleFrom ? DOUBLE : 1);
  if (boosted) me.boost--;
  me.dist += moved;
  const claw = race.mods.has('claw');
  if (salvage && correct) me.dist += claw ? CLAW_FUEL : FUEL;
  if (salvage && !correct) me.dist = Math.max(0, me.dist - (claw ? CLAW_LOSS : WRECK_LOSS));
  for (const r of rivals) {
    if (r.skip) r.skip--;
    else if (Math.random() < rivalP(r.dist, me.dist, race.rivalP)) r.dist++;
  }
  // A hit always lands one riddle after its warning, so no warning is pending here.
  const warn = shuffle(rivals).find((r) => mayWarn(r, me, race.n, race.lastHit));
  if (warn) warn.warn = warn.fired = true;
  return { moved, boosted, turbo, pre, hit, blocked, warn };
}

// Steps the track shows from start to finish line. It stretches when a racer gets ahead of the 12-riddle pace
// (boosters, Fuel), so every step still shows; it never shrinks, so nobody moves without a reason.
export const trackLen = (prev, dists, left) => Math.max(prev, ...dists.map((d) => d + left));

// SPEC §7: half the races (every race on the Asteroid Belt), at one random allowed riddle, never on a box. Only on a review word without a Funkspruch,
// so a new word still appears twice and keeps its Funkspruch. -1 = no Wreck this race.
export function wreckSlot(ids, progress, speakAt, track) {
  const ok = WRECK_AT.filter((i) => !boxesOn(track).includes(i) && progress[ids[i]] && !speakAt.has(i));
  return ok.length && Math.random() < (TRACKS[track].wreckChance ?? WRECK_CHANCE) ? ok[Math.floor(Math.random() * ok.length)] : -1;
}

// The harder riddle's word: Box 1–2, most-missed first (ties at random); undefined if there is none.
export const salvageWord = (words, progress) =>
  shuffle(words.filter((w) => progress[w.id] && !progress[w.id].mastered && progress[w.id].box <= 2))
    .sort((a, b) => progress[b.id].timesWrong - progress[a.id].timesWrong)[0];
