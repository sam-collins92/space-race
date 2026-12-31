import { VERSION } from './version.js';
import { loadJSON, PACK_FILES } from './content.js';
import { speak, germanVoice, voiceReady, hasSpoken, unlockSpeech } from './voice.js';
import { isoDate, answer, riddleFor, composeRace, pickChoices, speakingSlots, progressReport, hintFor, shuffle, RACE_LEN } from './engine.js';
import { loadSave, writeSave, resetProgress, hashPin } from './save.js';
import { place, canRace, countRace, pickRivals, SHIPS, TIERS, myShip, shipLook, shipGoal, buyShip, sellPrice, canSell, sellShip, earnShips, PAY_CORRECT, SPEAK_REWARD, afterRiddle, trackLen, useItem, wreckSlot, salvageWord,
  TRACKS, trackGoal, countPerfect, earnTracks, boxesOn, BOOSTS, payRace, useHint, hintCost, FREE_HINTS, buy, PRICES, SHOP_ITEMS, interestOn, FUEL, CLAW_FUEL, openBox,
  MODULES, ENERGY_MAX, RECHARGE_PRICE, buyModule, fitModule, removeModule, inSlot, working, orbitMax, lowEnergy, useEnergy, needsCharge, recharge } from './race.js';
import { DEFS, CODE_ROCKETS, rocketSVG, SCENES, addFill, ITEM_IDS, addItemDrawing, itemSVG, BOLT, MYSTERY_BOX, WRECK, WARNING,
  COIN, VAULT, COUNTER, STAR, ICONS, medal, CONSTELLATIONS } from './art.js';
import { sfx, unlockAudio, playBlob } from './sound.js';
import { openMic, record, closeMic } from './mic.js';

const $ = (id) => document.getElementById(id);

if ('serviceWorker' in navigator) {
  // updateViaCache 'none' so an online launch always sees a new sw.js (STAGES: updates within one relaunch).
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}

// Owner request: "?sternbild-test" in the address opens the star map with pretend progress, so it can be
// checked without weeks of play, and ships can be bought without saving up. Everything lives in memory only: his real save is never read or written.
const TEST = new URLSearchParams(location.search).has('sternbild-test');
const store = TEST ? { data: {}, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = v; } } : localStorage;
const state = loadSave(store);
const save = () => writeSave(state, store);
let ui, packs, words, drawings = [], backgrounds = [];
const mine = () => shipLook(state.rocket, drawings, CODE_ROCKETS); // the picture of the ship he flies
const say = (text) => speak(text, state.settings.speechRate);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Resolves once what was just put on screen has been drawn: the 2nd frame only starts after the 1st is done.
const drawn = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const tapped = (el) => new Promise((r) => { el.onclick = () => r(); });
const show = (id) => { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; };

// The ship drawings that are actually uploaded; a missing one is shown code-drawn (SPEC §15).
const loadDrawings = () => Promise.all(Object.keys(SHIPS).map((id) => new Promise((r) => {
  const img = new Image();
  img.onload = () => {
    try { addFill(id, img); } catch {} // without its fill the rocket is still shown, just hollow
    r(id);
  };
  img.onerror = () => r(null);
  img.src = `art/rockets/${id}.png`;
}))).then((ids) => ids.filter(Boolean));

// His item drawings: one that isn't uploaded yet keeps its code-drawn version (SPEC §15).
const loadItems = () => Promise.all(ITEM_IDS.map((id) => new Promise((r) => {
  const img = new Image();
  img.onload = () => r(addItemDrawing(id, img));
  img.onerror = () => r();
  img.src = `art/items/${id}.png`;
})));

// The supplied track backgrounds (SPEC §24); a missing one keeps the code-drawn scenery.
const loadBackgrounds = () => Promise.all(Object.keys(TRACKS).map((id) => new Promise((r) => {
  const img = new Image();
  img.onload = () => r(id);
  img.onerror = () => r(null);
  img.src = `art/tracks/${id}.jpg`;
}))).then((ids) => ids.filter(Boolean));

async function start() {
  $('version').textContent = 'v' + VERSION;
  document.body.insertAdjacentHTML('beforeend', DEFS);
  for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = ICONS[el.dataset.icon];
  try {
    ui = await loadJSON('content/ui-en.json');
  } catch {
    show('hangar');
    $('status').textContent = 'Error: content/ui-en.json'; // the UI text itself is missing, so nothing to translate with
    return;
  }
  for (const el of document.querySelectorAll('[data-ui]')) el.textContent = ui[el.dataset.ui];
  $('replay').setAttribute('aria-label', ui.replay);
  $('brief-replay').setAttribute('aria-label', ui.replayLine);
  $('funk-replay').setAttribute('aria-label', ui.hearWord);
  $('star-prev').setAttribute('aria-label', ui.prevPage);
  $('star-next').setAttribute('aria-label', ui.nextPage);

  try {
    packs = await Promise.all(PACK_FILES.map(loadJSON));
  } catch {
    show('hangar');
    $('status').textContent = ui.contentError;
    return;
  }
  words = packs.flatMap((p) => p.words);
  [drawings, backgrounds] = await Promise.all([loadDrawings(), loadBackgrounds(), loadItems()]);
  state.rocket = myShip(state);

  $('race').onclick = trackScreen;
  $('choose-btn').onclick = () => dockScreen();
  $('choose-back').onclick = showHangar;
  $('to-hangar').onclick = showHangar;
  for (const b of document.querySelectorAll('.home')) b.onclick = showHangar;
  $('bank-btn').onclick = bankScreen;
  $('shop-btn').onclick = () => shopScreen();
  $('stars-btn').onclick = () => sternbild();
  swipePages();
  for (const el of document.querySelectorAll('.coin-slot')) el.innerHTML = COIN;
  $('quit').onclick = askQuit;
  $('vault').innerHTML = VAULT;
  $('counter').innerHTML = COUNTER;
  $('parent-btn').onclick = parentLock;
  $('pin-back').onclick = showHangar;
  $('reset-btn').onclick = askReset;
  $('pin-change').onclick = changePin;
  setInterval(raceButton, 60000);
  document.addEventListener('visibilitychange', raceButton);
  $('keypad').replaceChildren(...[1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 'del'].map((k) => {
    const b = Object.assign(document.createElement('button'), { className: 'key' });
    b.dataset.k = k;
    if (k === 'del') {
      b.innerHTML = ICONS.del;
      b.setAttribute('aria-label', ui.deleteDigit);
    } else b.textContent = k;
    return b;
  }));

  // Don't keep him waiting long for a slow voice; the briefing speaks each line as soon as the voice is there.
  await Promise.race([voiceReady(), wait(1500)]);
  voiceNote();
  voiceReady().then(voiceNote);
  if (TEST) {
    state.briefingSeen = true;
    state.balance = 5000; // enough to buy, fly and sell every ship
    state.racesPlayed = 9; // so one finished race unlocks two tracks,
    state.perfectRow = 2; // and a perfect one the third
    state.settings.racesPerDay = null; // so a module's 5 races of energy can be played through in one go
    words.forEach((w, i) => { if (i < 30 || i % 3 !== 2) state.words[w.id] = { box: 5, mastered: true, due: '2099-01-01', timesWrong: 0, lastWrong: null }; });
    $('test-note').hidden = false;
    return sternbild();
  }
  if (!state.pin) await pinSetup(); // SPEC §3: first launch starts with the parent's PIN
  if (state.briefingSeen) showHangar();
  else briefing();
}

function voiceNote() { $('voice-note').textContent = germanVoice() ? '' : ui.noGermanVoice; }

function showBalance() {
  for (const el of document.querySelectorAll('.balance-n')) el.textContent = state.balance;
  for (const el of document.querySelectorAll('.balance')) el.setAttribute('aria-label', `${state.balance} ${ui.balance}`);
}

function showHangar() {
  showBalance();
  $('my-rocket').innerHTML = rocketSVG(mine(), 'cyan');
  $('my-rocket').append(orbitEl());
  $('status').innerHTML = `<span class="ico">${STAR}</span> ${ui.starsTotal.replace('{n}', words.filter((w) => state.words[w.id]?.mastered).length).replace('{t}', words.length)}`;
  raceButton();
  energyReminder();
  show('hangar');
}

const moduleText = (text, id) => text.replace('{name}', ui.modules[id].name).replace('{n}', RECHARGE_PRICE);

// SPEC §23: warns about a fitted module with 1 race left, or empty. Tapping it opens the Space Dock, where he recharges.
function energyReminder() {
  $('energy').replaceChildren(...lowEnergy(state).map((id) => {
    const b = Object.assign(document.createElement('button'), { className: 'low', onclick: () => dockScreen() });
    b.innerHTML = `<span class="ico">${ICONS[id]}</span><span></span>`;
    b.lastChild.textContent = moduleText(state.modules[id].energy ? ui.lowEnergy : ui.noEnergy, id);
    return b;
  }));
}

function rechargeButton(id) {
  const b = Object.assign(document.createElement('button'), { className: 'recharge', disabled: state.balance < RECHARGE_PRICE });
  b.innerHTML = `<span class="ico">${ICONS.charge}</span><span></span><span class="price">${COIN}${RECHARGE_PRICE}</span>`;
  b.children[1].textContent = ui.recharge;
  b.setAttribute('aria-label', moduleText(ui.rechargeFor, id));
  b.onclick = () => {
    if (!recharge(state, id)) return;
    save();
    sfx('plink');
    dockScreen(moduleText(ui.recharged, id));
    comic('KLING!', $('choose'));
  };
  return b;
}

const note = (className, textContent) => Object.assign(document.createElement('p'), { className, textContent });
function bigButton(icon, label, onclick, className = 'big alt') {
  const b = Object.assign(document.createElement('button'), { className, onclick });
  b.innerHTML = `<span class="ico">${icon}</span> <span></span>`;
  b.lastChild.textContent = label;
  return b;
}

// The daily limit resets at midnight (iPad clock), so this also runs every minute and whenever the game
// comes back on screen: a Hangar left open overnight then unlocks the Race button by itself.
function raceButton() {
  const ok = canRace(state.racesToday, state.settings.racesPerDay, isoDate());
  $('race').disabled = !ok;
  $('race-icon').innerHTML = ok ? ICONS.race : ICONS.charge;
  $('race-label').textContent = ok ? ui.race : ui.recharging;
  $('race-sub').hidden = ok;
}

// SPEC §3: shown once. Pictures follow the 6 briefing lines of pack1.json in order.
async function briefing() {
  // Owner request: a "Spiel beginnen" tap first, so the iPad lets line 1 be spoken as soon as it appears.
  show('start');
  await new Promise((r) => { $('start-btn').onclick = () => { unlockSpeech(); r(); }; });
  const [a, b] = pickRivals(mine(), drawings, CODE_ROCKETS);
  const pics = [
    '<img class="app-rocket" src="icons/icon-512.png" alt="">', // owner request: the app icon's rocket
    rocketSVG(mine(), 'cyan'),
    rocketSVG(a, 'magenta') + rocketSVG(b, 'amber'),
    ICONS.tap,
    `<div class="flying">${rocketSVG(mine(), 'cyan')}</div>`,
    ICONS.flag,
  ];
  show('briefing');
  let current;
  for (const [i, line] of packs.flatMap((p) => p.briefing).entries()) {
    current = line;
    $('brief-pic').innerHTML = pics[i] || '';
    $('brief-de').textContent = line.de;
    $('brief-en').textContent = line.en;
    $('brief-replay').onclick = () => say(line.de);
    // Line 1 often appears before the iPad's voice has loaded: speak it as soon as the voice arrives,
    // unless he has already moved on.
    voiceReady().then(() => current === line && say(line.de));
    await tapped($('brief-next'));
    // Nothing has played yet: the iPad blocked line 1 because no tap came first. This tap speaks it
    // instead of moving on (once, so a broken voice can never trap him here).
    if (!hasSpoken() && germanVoice()) {
      speechSynthesis.cancel(); // drop the blocked attempt so the line doesn't play twice
      say(line.de);
      await tapped($('brief-next'));
    }
  }
  state.briefingSeen = true;
  save();
  showHangar();
}

// SPEC §3/§21: the Space Dock, one row per tier.
function dockScreen(msg = '') {
  showBalance();
  $('choose-msg').textContent = msg;
  const { slots } = TIERS[SHIPS[state.rocket].tier];
  $('slot-ship').innerHTML = rocketSVG(mine(), 'cyan');
  $('slots').replaceChildren(...Array.from({ length: slots }, (_, slot) => slotEl(slot)));
  $('rockets').replaceChildren(...Object.keys(TIERS).map((tier) => {
    const row = document.createElement('div');
    row.className = 'tier';
    row.append(Object.assign(document.createElement('h2'), { textContent: ui.tiers[tier] }),
      ...Object.keys(SHIPS).filter((id) => SHIPS[id].tier === tier).map(shipCard));
    return row;
  }));
  show('choose');
}

// One upgrade slot of the ship he flies: tap it to fit or remove a module. A module that is nearly or fully empty also gets its Recharge button.
function slotEl(slot) {
  const el = document.createElement('div'), b = document.createElement('button'), id = inSlot(state, slot);
  el.className = 'mod-slot';
  b.className = 'slot-btn' + (id ? '' : ' free');
  b.innerHTML = `<span class="ico">${ICONS[id || 'plus']}</span>`;
  b.onclick = () => askModule(slot);
  el.append(b);
  let label = id ? ui.modules[id].name : ui.slotEmpty;
  if (id && MODULES[id].active) {
    const { energy } = state.modules[id];
    b.classList.toggle('flat', !energy);
    b.insertAdjacentHTML('beforeend', `<span class="energy"><span class="ico">${ICONS.charge}</span>${energy}/${ENERGY_MAX}</span>`);
    label = ui.slotFull.replace('{name}', label).replace('{e}', energy).replace('{max}', ENERGY_MAX);
    if (needsCharge(state, id)) {
      el.classList.add('warn-low');
      el.append(rechargeButton(id));
    }
  }
  b.setAttribute('aria-label', `${ui.slot.replace('{n}', slot + 1)}: ${label}`);
  return el;
}

// SPEC §3: his module store, opened from one slot.
function askModule(slot) {
  const owned = Object.keys(MODULES).filter((id) => state.modules[id]);
  const close = () => { $('fit-ask').hidden = true; };
  $('fit-q').textContent = owned.length ? ui.slotAsk : ui.noModules;
  $('store').replaceChildren(...owned.map((id) => {
    const card = document.createElement('div'), { ship, slot: at, energy } = state.modules[id], here = ship === state.rocket && at === slot;
    card.className = 'stored' + (here ? ' owned' : '');
    card.innerHTML = `<span class="ico">${ICONS[id]}</span>`;
    const where = !ship ? ui.inStore : ship === state.rocket ? ui.inOtherSlot.replace('{n}', at + 1) : ui.onShip.replace('{n}', ship.split('-')[1]);
    const info = document.createElement('div');
    info.append(note('ware-name', ui.modules[id].name), note('need', [here ? ui.slot.replace('{n}', slot + 1) : where,
      ...(MODULES[id].active ? [ui.energyLeft.replace('{e}', energy).replace('{max}', ENERGY_MAX)] : [])].join(' · ')));
    card.append(info, bigButton(here ? ICONS.cross : ICONS[id], here ? ui.remove : ui.fit, () => {
      if (here) removeModule(state, id);
      else if (!fitModule(state, id, slot)) return;
      save();
      close();
      dockScreen(moduleText(here ? ui.moduleRemoved : ui.moduleFitted, id));
      sfx(here ? 'plink' : 'whoosh');
    }));
    return card;
  }));
  $('fit-shop').hidden = owned.length > 0;
  $('fit-shop').onclick = () => { close(); shopScreen(); };
  $('fit-no').onclick = close;
  $('fit-ask').hidden = false;
}

function shipCard(id) {
  const card = document.createElement('div'), owned = state.ships.includes(id), flying = id === state.rocket;
  card.className = 'ship' + (flying ? ' picked' : '') + (owned ? '' : ' locked');
  const pic = document.createElement(owned ? 'button' : 'div');
  pic.className = 'ship-pic';
  pic.innerHTML = rocketSVG(shipLook(id, drawings, CODE_ROCKETS), 'cyan') + (owned ? '' : `<span class="ico">${ICONS.lock}</span>`);
  card.append(pic);
  if (owned) {
    pic.append(Object.assign(document.createElement('span'), { textContent: flying ? ui.flying : ui.fly }));
    pic.setAttribute('aria-label', `${ui.ship.replace('{n}', id.split('-')[1])}: ${flying ? ui.flying : ui.fly}`);
    pic.onclick = () => {
      state.rocket = id;
      save();
      dockScreen(ui.rocketPicked);
      const now = $('rockets').querySelector('.picked');
      flash(now, 'boost');
      comic('ZISCH!', now);
      sfx('whoosh');
    };
    if (canSell(state, id)) card.append(bigButton(COIN, ui.sell, () => askSell(id)));
    return card;
  }
  const info = document.createElement('div'), { price, wins } = SHIPS[id];
  info.className = 'ship-info';
  if (price) {
    info.innerHTML = `<p class="price">${COIN} ${price}</p>`;
    const b = bigButton(COIN, ui.buy, () => {
      if (!buyShip(state, id)) return;
      save();
      sfx('plink');
      dockScreen(ui.shipBought);
      comic('KLING!', $('choose'));
    });
    b.disabled = state.balance < price;
    info.append(b);
    if (b.disabled) info.append(note('need', ui.needMore.replace('{n}', price - state.balance)));
  } else {
    const { have, need } = shipGoal(state, id);
    info.append(note('goal', (wins ? ui.goalWins : ui.goalMastered).replaceAll('{t}', need).replace('{n}', have)));
  }
  card.append(info);
  return card;
}

function askSell(id) {
  const n = sellPrice(id);
  $('sell-ship').innerHTML = rocketSVG(shipLook(id, drawings, CODE_ROCKETS), 'cyan');
  $('sell-q').textContent = ui.sellAsk.replace('{n}', n);
  $('sell-ask').hidden = false;
  $('sell-no').onclick = () => { $('sell-ask').hidden = true; };
  $('sell-yes').onclick = () => {
    $('sell-ask').hidden = true;
    if (!sellShip(state, id)) return;
    save();
    sfx('plink');
    dockScreen(ui.sold.replace('{n}', n));
    comic('KLING!', $('choose'));
  };
}

// SPEC §3 (owner request): quitting abandons the race for good; it doesn't count towards the daily limit.
// Answers already given were saved as he went, so they still count for learning.
const LOOK_FIRST = 500; // ms the new race is on screen before its first riddle is read
let raceToken = null, pause = null;
function askQuit() {
  let resume;
  pause = new Promise((r) => (resume = r));
  $('quit-ask').hidden = false;
  const close = (quit) => () => {
    $('quit-ask').hidden = true;
    if (quit) {
      state.perfectRow = 0; // SPEC §24
      save();
      raceToken = null; // before resuming, so the race stops at once
      speechSynthesis.cancel();
      showHangar();
    }
    pause = null;
    resume();
  };
  $('keep-racing').onclick = close(false);
  $('quit-race').onclick = close(true);
}

// Code-drawn scenery changes every race (SPEC §4): a new one is dealt to each track when Track select opens,
// so a track without its own background races through the scene its card showed.
let scenes;
const dealScenes = () => {
  const deck = shuffle(SCENES);
  scenes = Object.fromEntries(Object.keys(TRACKS).map((id, i) => [id, deck[i % deck.length]]));
};
dealScenes();
const backdrop = (id) => (backgrounds.includes(id) ? `<img src="art/tracks/${id}.jpg" alt="">` : scenes[id]);

// SPEC §3/§24: opens after tapping Race, with the last-used track already picked.
function trackScreen() {
  dealScenes();
  let picked = state.lastTrack;
  $('track-cards').replaceChildren(...Object.entries(TRACKS).map(([id, { races, perfect }]) => {
    const owned = state.tracks.includes(id), card = document.createElement(owned ? 'button' : 'div'), name = note('track-name', ui.tracks[id].name);
    card.className = 'track-card' + (owned ? '' : ' locked') + (id === picked ? ' picked' : '');
    card.innerHTML = `<div class="track-pic">${backdrop(id)}</div>` + (owned ? '' : `<span class="ico">${ICONS.lock}</span>`);
    name.lang = 'de';
    card.append(name, note('', ui.tracks[id].twist));
    if (owned) {
      card.setAttribute('aria-pressed', id === picked);
      card.onclick = () => {
        picked = id;
        for (const c of $('track-cards').querySelectorAll('button')) {
          c.classList.toggle('picked', c === card);
          c.setAttribute('aria-pressed', c === card);
        }
      };
    } else {
      const { have, need } = trackGoal(state, id);
      card.append(note('unlock', (races ? ui.goalRaces : perfect ? ui.goalPerfect : ui.goalMastered).replaceAll('{t}', need).replace('{n}', have)));
    }
    return card;
  }));
  $('go').onclick = () => {
    unlockSpeech(); // the first riddle is read a moment later, and the iPad only allows speech that a tap has started
    unlockAudio(); // the same goes for the audio engine, which measures the microphone before he taps it
    race(picked);
  };
  show('tracks');
}

async function race(track) {
  const today = isoDate();
  if (!canRace(state.racesToday, state.settings.racesPerDay, today)) return;
  state.lastTrack = track;
  save();
  const ids = composeRace(words, state.words, today);
  const speakAt = speakingSlots(ids, state.words);
  const wreckAt = wreckSlot(ids, state.words, speakAt, track);
  const [a, b] = pickRivals(mine(), drawings, CODE_ROCKETS);
  const racers = [[mine(), 'cyan'], [a, 'magenta'], [b, 'amber']].map(([rocket, color]) => {
    const el = document.createElement('div');
    el.className = 'lane ' + color;
    el.innerHTML = `<div class="racer"><div class="bob">${rocketSVG(rocket, color, true)}</div></div>`;
    return { el, color, dist: 0, skip: 0 };
  });
  const [me, ...rivals] = racers;
  const mods = working(state); // the Shield and the Laser cannon leave this set once used
  const run = { racers, n: 0, lastHit: -Infinity, streak: 0, rivalP: TIERS[SHIPS[state.rocket].tier].rivalP, mods, doubleFrom: TRACKS[track].doubleFrom };
  const myRacer = me.el.firstChild;
  // Owner request: he can quit mid-race. Every pause in the race goes through go(), which holds while
  // "Quit this race?" is open and never returns once he has quit, so an abandoned race does nothing more.
  const token = (raceToken = {});
  const go = async (p) => {
    const v = await p;
    while (pause) await pause;
    return raceToken === token ? v : new Promise(() => {});
  };
  $('quit').hidden = false;
  state.hintsUsed = [];
  showHintCount();
  $('track-cards').replaceChildren(); // a scene's clip shape is found by its id, which must not also sit on a hidden card
  $('planets').innerHTML = backdrop(track);
  $('lanes').replaceChildren(rivals[0].el, me.el, rivals[1].el); // his lane in the middle, so his orbit fits on the track
  len = RACE_LEN;
  draw(racers);
  let right = 0;
  const score = () => {
    const p = place(me.dist, rivals.map((r) => r.dist));
    $('score-place').innerHTML = `<span class="ico">${medal(p)}</span> ${ui.placeShort[p - 1]}`;
    $('score-right').innerHTML = `<span class="ico">${STAR}</span> ${right} / ${RACE_LEN}`;
  };
  score();
  show('race-screen');

  // SPEC §5: items are tapped between riddles, i.e. while a riddle waits for his answer.
  let itemsOn = false;
  const showOrbit = (fresh) => {
    myRacer.querySelector('.orbit')?.remove();
    const o = orbitEl(useOrbit, fresh);
    o.classList.toggle('off', !itemsOn);
    myRacer.append(o);
  };
  const itemsAllowed = (on) => {
    itemsOn = on;
    myRacer.querySelector('.orbit').classList.toggle('off', !on);
    $('laser').disabled = !on;
  };
  async function hitOne(r, svg) {
    await shot(myRacer, r.el.firstChild, svg);
    comic('BUMM!', r.el.firstChild);
    flash(r.el, 'shake');
  }
  $('laser').hidden = !mods.has('laser');
  $('laser').onclick = () => {
    if (!itemsOn || !mods.delete('laser')) return; // once per race
    $('laser').hidden = true;
    banner(ui.modules.laser.use, ICONS.laser);
    for (const r of useItem('laser', me, rivals)) hitOne(r, BOLT);
  };
  async function useOrbit(k) {
    if (!itemsOn) return;
    const [id] = state.orbit.splice(k, 1);
    save();
    showOrbit();
    banner(ui.items[id].use, itemSVG(id));
    const hit = useItem(id, me, rivals);
    if (BOOSTS[id]) zisch(myRacer);
    else if (id === 'distraction-satellite') for (const r of rivals) r.el.classList.add('blur');
    else if (id === 'takeaway-satellite') {
      for (const r of hit) flash(r.el, 'shake');
      comic('KNATTER!', $('track'));
      sfx('sputter');
    } else {
      for (const r of hit) await hitOne(r, itemSVG(id)); // one hit after another, as in his sketch
    }
  }
  showOrbit();

  const newStars = [];
  for (const [i, id] of ids.entries()) {
    $('finish').classList.toggle('near', i >= RACE_LEN - 3);
    let word = words.find((w) => w.id === id), riddle = riddleFor(word, state.words[id]), salvage = false, thing = null;
    if (i === wreckAt) {
      thing = ahead(me, WRECK);
      salvage = await go(wreckChoice());
      if (salvage) {
        word = salvageWord(words, state.words) || word;
        riddle = word.riddles[word.riddles.length - 1]; // its highest riddle level
      }
    }
    const isBox = boxesOn(track).includes(i);
    if (isBox) thing = ahead(me, MYSTERY_BOX);

    if (i + 1 === TRACKS[track].doubleFrom) banner(ui.tracks[track].use, ICONS.race);
    itemsAllowed(true);
    const wasMastered = state.words[word.id]?.mastered;
    const correct = await go(askRiddle(word, riddle.de, i === 0 && go(drawn().then(() => wait(LOOK_FIRST)))));
    if (!wasMastered && state.words[word.id].mastered) newStars.push(word);
    itemsAllowed(false);
    const out = afterRiddle(run, correct, salvage);
    for (const r of rivals) r.el.classList.remove('blur');
    right += correct;
    score();
    len = trackLen(len, racers.map((r) => r.dist), RACE_LEN - run.n);
    await go(wait(450)); // let the effect sound finish before German speech (SPEC §16)

    // A rival's hit lands first; his answer shows after it, so a correct answer always ends with him moving forward.
    if (out.hit) {
      out.hit.el.querySelector('.warn')?.remove();
      await go(shot(out.hit.el.firstChild, myRacer, itemSVG(Math.random() < 0.5 ? 'asteroid' : 'rapid-missile-shooter', out.hit.color), out.blocked && (() => {
        comic('BUMM!', myRacer);
        flash(myRacer, 'shielded');
        banner(ui.modules.shield.use, ICONS.shield);
      })));
      if (!out.blocked) knatter(me);
      const end = me.dist;
      me.dist = out.pre;
      draw([me]);
      me.dist = end;
      await go(wait(900));
    }
    draw(racers);
    if (out.boosted) zisch(myRacer);
    if (out.turbo) banner(ui.modules.turbo.use, ICONS.turbo);
    if (salvage && correct) {
      banner(ui.items['fuel-boost'].use.replace('{n}', mods.has('claw') ? CLAW_FUEL : FUEL), itemSVG('fuel-boost'));
      zisch(myRacer);
    }
    if (salvage && !correct && mods.has('claw')) banner(ui.modules.claw.use, ICONS.claw);
    else if (salvage && !correct) knatter(me);
    if (thing) {
      thing.classList.add(isBox && correct ? 'open' : 'drift');
      setTimeout(() => thing.remove(), 1300);
    }
    if (isBox && correct) {
      const { items, coins } = openBox(state, place(me.dist, rivals.map((r) => r.dist)), mods), names = items.map((x) => ui.items[x].name);
      if (items.length) showOrbit(state.orbit.length - items.length);
      if (coins) comic('KLING!', $('track'));
      banner([names.length === 2 ? ui.newItems.replace('{a}', names[0]).replace('{b}', names[1]) : names.length ? ui.newItem.replace('{name}', names[0]) : '',
        coins ? ui.orbitFull.replace('{n}', coins) : ''].join(' ').trim(), items.map((x) => itemSVG(x)).join(''));
      save();
      sfx('plink');
    }
    if (out.warn) out.warn.el.firstChild.insertAdjacentHTML('beforeend', `<div class="warn">${WARNING}</div>`);
    if (run.streak && run.streak % 3 === 0) comic('SUPER!', $('track'));
    // A Funkspruch speaks the word itself, but not a riddle's own answer ("Eine Nase!", SPEC §14).
    if (riddle.say || !speakAt.has(i)) await go(say(riddle.say || word.spoken));
    if (speakAt.has(i)) await go(funkspruch(word));
    await go(wait(900));
  }
  $('laser').hidden = true;
  $('quit').hidden = true; // the race is won or lost now; nothing left to quit
  // Race over: the rockets fly over the finish line in finishing order (ties: his first), then Results.
  for (const r of [...racers].sort((x, y) => y.dist - x.dist || (y === me) - (x === me))) {
    r.el.firstChild.style.left = '115%';
    flash(r.el.firstChild);
    await wait(450);
  }
  await wait(1000);
  const p = place(me.dist, rivals.map((r) => r.dist));
  state.racesToday = countRace(state.racesToday, today);
  state.racesPlayed++;
  if (p === 1) state.wins++;
  countPerfect(state, right, p);
  const pay = payRace(state, p, right, today);
  const newShips = earnShips(state), newTracks = earnTracks(state);
  useEnergy(state);
  save();
  results(p, right, pay, newStars, newShips, newTracks);
}

// SPEC §5: up to 3 items (4 with the Cargo bay) circling his rocket. In a race they're buttons (tap → use); in the
// Hangar the slots are pictures, empty ones shown as dashed rings. A 4th item stays his if he removes the Cargo bay.
function orbitEl(tap, fresh) {
  const o = document.createElement('div');
  o.className = 'orbit';
  const n = tap ? state.orbit.length : Math.max(orbitMax(working(state)), state.orbit.length);
  for (let k = 0; k < n; k++) {
    const id = state.orbit[k], slot = document.createElement('div'), el = document.createElement(tap ? 'button' : 'div');
    slot.className = 'slot';
    slot.style.setProperty('--a', (360 / n) * k + 'deg');
    if (id) {
      el.innerHTML = itemSVG(id);
      el.setAttribute('aria-label', ui.items[id].name);
      if (k >= fresh) el.className = 'new';
      if (tap) el.onclick = () => tap(k);
    } else el.className = 'empty';
    slot.append(el);
    o.append(slot);
  }
  return o;
}

// The mystery box or the Wreck, in his lane one step ahead of him.
function ahead(racer, svg) {
  const el = Object.assign(document.createElement('div'), { className: 'ahead', innerHTML: svg });
  el.style.left = pos(racer.dist + 1) + '%';
  racer.el.append(el);
  return el;
}

function wreckChoice() {
  $('wreck-art').innerHTML = WRECK;
  $('wreck').hidden = false;
  return new Promise((r) => {
    const pick = (salvage) => () => { $('wreck').hidden = true; r(salvage); };
    $('fly-past').onclick = pick(false);
    $('salvage').onclick = pick(true);
  });
}

// An asteroid, missile (his drawings) or laser bolt flying from one rocket to another on the track.
// bounce: called when it arrives, after which it bounces off instead of hitting (his Shield).
async function shot(from, to, svg, bounce) {
  const t = $('track').getBoundingClientRect();
  const at = (e) => {
    const r = e.getBoundingClientRect();
    return `translate(${r.left - t.left + r.width / 2 - 30}px, ${r.top - t.top + r.height / 2 - 30}px)`;
  };
  const el = Object.assign(document.createElement('div'), { className: 'shot', innerHTML: svg });
  $('track').append(el);
  sfx('whoosh');
  try {
    await el.animate([{ transform: at(from) }, { transform: at(to) }], { duration: 700, easing: 'ease-in' }).finished;
    if (bounce) {
      bounce();
      await el.animate([{ transform: at(to) }, { transform: at(to) + ' translate(-180px, -160px) rotate(-1turn)', opacity: 0 }], { duration: 600, easing: 'ease-out' }).finished;
    }
  } catch {} // a cancelled animation must not stop the race
  el.remove();
}

function zisch(el) {
  comic('ZISCH!', el);
  flash(el, 'boost');
  sfx('whoosh');
}

function knatter(racer) {
  comic('KNATTER!', racer.el.firstChild);
  flash(racer.el, 'shake');
  sfx('sputter');
}

let bannerTimer;
function banner(text, art) {
  $('banner-art').innerHTML = art;
  $('banner-art').hidden = !art;
  $('banner-text').textContent = text;
  $('banner').hidden = false;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { $('banner').hidden = true; }, 3000);
}

// Nose at 18% at the start (room for his orbit), on the finish line (90%) after `len` steps (see trackLen).
let len = RACE_LEN;
const pos = (dist) => 18 + (72 * Math.min(dist, len)) / len;

// A rocket that moved gets a burst of flame while it glides forward.
function draw(racers) {
  for (const r of racers) {
    r.el.firstChild.style.left = pos(r.dist) + '%';
    if (r.dist !== r.shown) flash(r.el.firstChild);
    r.shown = r.dist;
  }
}

function flash(el, cls = 'surge') {
  el.classList.remove(cls);
  void el.offsetWidth; // restart the animation if it happens twice in a row
  el.classList.add(cls);
}

function results(p, right, { earned, bonus, hints }, stars, ships, tracks) {
  $('medal').innerHTML = medal(p);
  $('place').textContent = ui.places[p - 1];
  // What he has just unlocked takes the place of his own rocket (SPEC §21, §24).
  $('result-rocket').hidden = ships.length + tracks.length > 0;
  $('result-rocket').innerHTML = rocketSVG(mine(), 'cyan');
  $('new-ships').innerHTML = ships.map((id) => rocketSVG(shipLook(id, drawings, CODE_ROCKETS), 'cyan')).join('');
  $('planets').replaceChildren(); // the race's scene may be shown again below, and its clip shape must not sit on a hidden screen
  $('new-ship').hidden = !ships.length;
  $('new-track').hidden = !tracks.length;
  $('new-tracks').replaceChildren(...tracks.map((id) => {
    const el = document.createElement('div'), name = note('track-name', ui.tracks[id].name);
    name.lang = 'de';
    el.innerHTML = `<div class="track-pic">${backdrop(id)}</div>`;
    el.append(name);
    return el;
  }));
  $('earned').textContent = ui.earned.replace('{n}', earned);
  // Without a correct answer the place pays nothing, so it isn't listed.
  $('pay-sum').textContent = ui.paySum.replace('{n}', right).replace('{each}', PAY_CORRECT).replace('{sum}', right * PAY_CORRECT)
    + (right ? ui.payPlace.replace('{place}', ui.placeShort[p - 1]).replace('{n}', bonus) : '')
    + (hints ? ui.payHints.replace('{n}', hints) : '')
    + (hints > right * PAY_CORRECT + bonus ? ui.payFloor : '');
  $('new-stars').innerHTML = `${ui.newStars} ${stars.map((w) => `<span class="ico">${STAR}</span>${w.emoji}`).join(' ')}`; // emoji come from the reviewed content file
  $('new-stars').hidden = !stars.length;
  show('results');
  sfx('chime');
  if (earned) setTimeout(() => { comic('KLING!', $('results')); sfx('plink'); }, 700);
  if (ships.length) setTimeout(() => { zisch($('new-ships')); }, 1900); // after KLING! has faded
}

// SPEC §3/§8: all his Sterntaler live here; every interest payment is listed, or what a race today would pay.
function bankScreen() {
  showBalance();
  const paid = state.lastInterest?.date === isoDate();
  $('bank-today').textContent = paid
    ? ui.interestPaid.replace('{n}', state.lastInterest.amount)
    : ui.interestNext.replace('{n}', interestOn(state.balance));
  // Today's payment is the first row of the list, so it isn't said twice.
  $('bank-today').hidden = paid && state.lastInterest.amount > 0;
  $('bank-log-box').hidden = !state.interestLog.length;
  $('bank-log').replaceChildren(...state.interestLog.map(({ date, amount }) => {
    const row = document.createElement('li'), day = document.createElement('span'), sum = document.createElement('span');
    day.textContent = date === isoDate() ? ui.today : new Date(date + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    sum.innerHTML = `+${amount} ${COIN}`;
    row.append(day, sum);
    return row;
  }));
  show('bank');
}

// One card in the Shop. A module also has its effect and whether it needs energy.
function ware({ art, name, price, owned, got, lines = [], purchase, bought }) {
  const card = document.createElement('div');
  card.className = 'ware' + (owned ? ' owned' : '');
  card.innerHTML = `<div class="ware-art">${art}</div>`;
  card.append(note('ware-name', name), ...lines);
  card.insertAdjacentHTML('beforeend', `<p class="price">${COIN} ${price}</p>`);
  if (owned) {
    card.append(note('got', got));
    return card;
  }
  const b = bigButton(COIN, ui.buy, () => {
    if (!purchase()) return;
    save();
    sfx('plink');
    shopScreen(bought.replace('{name}', name));
    comic('KLING!', $('shop'));
  }, 'big');
  b.disabled = state.balance < price;
  card.append(b);
  if (b.disabled) card.append(note('need', ui.needMore.replace('{n}', price - state.balance)));
  return card;
}

function shopScreen(msg = '') {
  showBalance();
  $('shop-msg').textContent = msg;
  const top = msg ? $('shelves').scrollTop : 0; // stay where he was after buying
  $('wares').replaceChildren(...SHOP_ITEMS.map((id) => ware({
    art: itemSVG(id), name: ui.items[id].name, price: PRICES[id],
    owned: state.unlocks.includes(id), got: ui.unlocked, purchase: () => buy(state, id), bought: ui.boughtMsg,
  })));
  $('module-wares').replaceChildren(...Object.entries(MODULES).map(([id, { price, active }]) => {
    const energy = note('ware-energy', '');
    energy.innerHTML = active ? `<span class="ico">${ICONS.charge}</span> ` : '';
    energy.append(active ? ui.needsEnergy.replace('{max}', ENERGY_MAX) : ui.noEnergyNeeded);
    return ware({
      art: ICONS[id], name: ui.modules[id].name, price, lines: [note('ware-effect', ui.modules[id].effect), energy],
      owned: !!state.modules[id], got: ui.moduleOwned, purchase: () => buyModule(state, id), bought: ui.moduleBought,
    });
  }));
  show('shop');
  $('shelves').scrollTop = top;
}

// SPEC §3: one star per mastered word. Owner request: each theme is a picture (js/art.js CONSTELLATIONS) whose
// faint outline shows from the start; each mastered word lights its star, and a line lights once both its stars are lit.
// One page per word pack (SPEC §3).
let page = 0;
function sternbild(to = 0) {
  page = to;
  const pack = packs[page], done = (w) => w && state.words[w.id]?.mastered;
  let svg = '';
  const lit = [];
  for (const theme of new Set(pack.words.map((w) => w.theme))) {
    const { pts, lines } = CONSTELLATIONS[theme], ws = pack.words.filter((w) => w.theme === theme);
    for (const [a, b] of lines) {
      const [[x1, y1], [x2, y2]] = [pts[a], pts[b]];
      svg += `<line class="${done(ws[a]) && done(ws[b]) ? 'on' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    }
    pts.forEach(([x, y], k) => {
      if (done(ws[k])) lit.push([ws[k], [x / 2, y]]); // the sky is 200 wide: halve x to get a percentage
      else svg += `<circle cx="${x}" cy="${y}" r="1"/>`;
    });
  }
  $('sky').innerHTML = `<svg viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">${svg}</svg>`;
  $('sky').append(...lit.map(([w, [x, y]]) => {
    const b = document.createElement('button');
    b.className = 'star';
    b.innerHTML = STAR;
    b.setAttribute('aria-label', w.word);
    Object.assign(b.style, { left: x + '%', top: y + '%' });
    b.onclick = () => {
      for (const s of $('sky').querySelectorAll('.star')) s.classList.toggle('picked', s === b);
      $('star-word').innerHTML = `<span class="star-emoji">${w.emoji}</span> <span class="art ${w.article}"></span><span class="noun"></span>`;
      $('star-word').querySelector('.art').textContent = w.article;
      $('star-word').querySelector('.art').hidden = !w.article;
      $('star-word').querySelector('.noun').textContent = ' ' + w.word;
      say(w.spoken);
    };
    return b;
  }));
  $('star-count').innerHTML = `<span class="ico">${STAR}</span> ${lit.length} / ${pack.words.length}`;
  $('star-dots').textContent = packs.map((_, i) => (i === page ? '●' : '○')).join('');
  $('star-prev').disabled = page === 0;
  $('star-next').disabled = page === packs.length - 1;
  $('star-word').textContent = lit.length ? '' : ui.noStars;
  show('sternbild');
}

function swipePages() {
  const turn = (by) => { if (packs[page + by]) sternbild(page + by); };
  $('star-prev').onclick = () => turn(-1);
  $('star-next').onclick = () => turn(1);
  let from = null;
  $('sky').onpointerdown = (e) => { from = e; };
  $('sky').onpointerup = (e) => {
    const dx = e.clientX - from?.clientX, dy = e.clientY - from?.clientY;
    from = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) turn(dx < 0 ? 1 : -1);
  };
}

// ---- Parent area (SPEC §18) ----

// One 4-digit entry on the keypad; resolves with the digits once the 4th is typed.
function typePin(title, msg = '') {
  $('pin-title').textContent = title;
  $('pin-msg').textContent = msg;
  show('pin');
  let pin = '';
  const dots = () => { $('pin-dots').textContent = '●'.repeat(pin.length) + '○'.repeat(4 - pin.length); };
  dots();
  return new Promise((resolve) => {
    for (const b of $('keypad').children) b.onclick = () => {
      pin = b.dataset.k === 'del' ? pin.slice(0, -1) : (pin + b.dataset.k).slice(0, 4);
      $('pin-msg').textContent = '';
      dots();
      if (pin.length === 4) resolve(pin);
    };
  });
}

async function pinSetup() {
  $('pin-back').hidden = true;
  await choosePin();
}

// Owner request: a new PIN from inside the parent area, keeping all progress. Hangar cancels and keeps the old PIN.
async function changePin() {
  $('pin-back').hidden = false;
  await choosePin();
  parentScreen('pin-done');
}

// Entered twice so a slip of the finger can't lock the parent out.
async function choosePin() {
  $('pin-note').textContent = ui.pinWarn;
  for (let msg = ''; ; msg = ui.pinMismatch) {
    const pin = await typePin(ui.pinChoose, msg);
    if (pin === await typePin(ui.pinRepeat)) {
      state.pin = await hashPin(pin);
      save();
      return;
    }
  }
}

// No lockout after wrong tries (SPEC §18). Leaving with the Hangar button simply abandons this wait.
async function parentLock() {
  $('pin-back').hidden = false;
  $('pin-note').textContent = '';
  for (let msg = ''; ; msg = ui.wrongPin) {
    if (await hashPin(await typePin(ui.pinEnter, msg)) === state.pin) return parentScreen();
  }
}

// done: the id of a confirmation to show (reset or PIN changed).
function parentScreen(done = '') {
  const options = (el, list, current, set) => el.replaceChildren(...list.map(([value, label]) => {
    const b = Object.assign(document.createElement('button'), { className: 'opt' + (value === current ? ' picked' : ''), textContent: label });
    b.onclick = () => { set(value); save(); parentScreen(); };
    return b;
  }));
  options($('set-races'), [...[1, 2, 3, 4, 5].map((n) => [n, String(n)]), [null, ui.unlimited]], state.settings.racesPerDay,
    (v) => { state.settings.racesPerDay = v; });
  options($('set-speech'), [[0.8, ui.slow], [1, ui.normal]], state.settings.speechRate, (v) => { state.settings.speechRate = v; });
  $('packs').replaceChildren(...packs.map((p) =>
    Object.assign(document.createElement('p'), { textContent: ui.packLine.replace('{p}', p.pack).replace('{n}', p.words.length) })));
  const { mastered, boxes, missed } = progressReport(words, state.words);
  // Words, emoji and articles come from the reviewed content file.
  $('report').innerHTML = `<p><span class="ico">${STAR}</span> ${ui.repMastered.replace('{n}', mastered)}</p>
    <p class="boxes">${boxes.map((n, i) => `<span>${ui.repBox.replace('{b}', i + 1).replace('{n}', n)}</span>`).join('')}</p>
    <p>${ui.repRaces.replace('{n}', state.racesPlayed)}</p>
    <h3>${ui.repMissed}</h3>
    ${missed.length ? `<ol class="missed">${missed.map((w) => `<li><span class="miss-emoji">${w.emoji}</span>
      <span lang="de">${w.article ? `<span class="art ${w.article}">${w.article}</span> ` : ''}${w.word}</span>
      <span class="miss-n">${ui.repWrong.replace('{n}', state.words[w.id].timesWrong)}</span></li>`).join('')}</ol>` : `<p>${ui.repNoMissed}</p>`}`;
  for (const id of ['reset-done', 'pin-done']) $(id).hidden = id !== done;
  show('parent');
}

// Two confirmations (SPEC §18): "Are you sure?", then typing RESET.
function askReset() {
  const step = (two) => {
    $('reset-q').textContent = two ? ui.resetType : ui.resetSure;
    $('reset-word').hidden = !two;
    $('reset-yes-label').textContent = two ? ui.reset : ui.resetYes;
    $('reset-yes').disabled = two;
  };
  step(false);
  $('reset-word').value = '';
  $('reset-ask').hidden = false;
  $('reset-word').oninput = () => { $('reset-yes').disabled = $('reset-word').value.trim() !== ui.resetWord; };
  $('reset-no').onclick = () => { $('reset-ask').hidden = true; };
  $('reset-yes').onclick = () => {
    if ($('reset-word').hidden) {
      step(true);
      $('reset-word').focus(); // inside the tap, so the iPad keyboard opens
      return;
    }
    Object.assign(state, resetProgress(state));
    save();
    $('reset-ask').hidden = true;
    parentScreen('reset-done');
  };
}

// SPEC §12. Required: the only way on is Weiter, which appears once the step is done.
async function funkspruch(word) {
  const hear = () => say(word.spoken);
  Object.assign($('funk-art'), { textContent: word.article, className: 'art ' + word.article, hidden: !word.article });
  $('funk-noun').textContent = word.word;
  $('funk-emoji').textContent = word.emoji;
  $('funk-replay').onclick = hear;
  for (const id of ['funk-mic', 'funk-ring', 'funk-aloud', 'funk-replay', 'funk-done', 'funk-test']) $(id).hidden = true;
  $('funk').hidden = false;
  await hear();
  // Only now: an open microphone changes the loudness of the iPad's voice (heard in testing). Its warm-up is over before
  // the button appears, so his tap records at once.
  const mic = await openMic();

  let rec = null;
  if (mic) {
    $('funk-mic').hidden = false;
    await tapped($('funk-mic'));
    unlockAudio();
    $('funk-mic').hidden = true;
    countdown();
    rec = await record(3000);
    $('funk-ring').hidden = true;
    closeMic(); // before the iPad speaks again
    await wait(300); // gives the iPad a moment to switch its sound back
  }
  if (rec) {
    const both = async () => { await hear(); return playBlob(rec); };
    const sound = await both();
    if (TEST && sound) micNote(mic, sound);
    state.balance += SPEAK_REWARD;
    save();
    comic('KLING!', $('funk'));
    sfx('plink');
    $('funk-again').onclick = async () => {
      $('funk-again').disabled = true; // a second tap mid-playback would play over itself
      unlockAudio();
      await both();
      $('funk-again').disabled = false;
    };
  } else {
    // Denied or no microphone: he says it out loud, no Sterntaler, and the race goes on.
    $('funk-aloud').hidden = $('funk-replay').hidden = false;
  }
  $('funk-again').hidden = !rec;
  $('funk-done').hidden = false;
  await tapped($('funk-next'));
  $('funk-again').onclick = null; // drops the last reference, so the recording is discarded
  $('funk').hidden = true;
}

// Test page only: what this iPad's microphone really did, because it can't be measured anywhere else.
function micNote(mic, sound) {
  const wave = sound.getChannelData(0), loud = (v) => Math.abs(v) > 0.005, s = (n) => n.toFixed(1), at = (i) => s(i / sound.sampleRate);
  $('funk-test').textContent = ui.micTest.replace('{woke}', s(mic.woke / 1000)).replace('{len}', s(sound.duration))
    .replace('{from}', at(wave.findIndex(loud))).replace('{to}', at(wave.findLastIndex(loud)));
  $('funk-test').hidden = false;
}

function countdown() {
  const ring = $('funk-ring');
  ring.hidden = false;
  ring.classList.remove('go');
  void ring.offsetWidth; // restart the ring animation
  ring.classList.add('go');
  [3, 2, 1].forEach((n, i) => setTimeout(() => { $('funk-count').textContent = n; }, i * 1000));
}

function comic(word, parent) {
  const el = document.createElement('div');
  el.className = 'comic';
  el.textContent = word;
  el.onanimationend = () => el.remove();
  parent.append(el);
}

// Resolves on the tap with whether it was right; the race then moves the rockets and speaks the answer.
// ready: a promise to wait for before reading the riddle out, unless he has already heard or answered it by then.
function askRiddle(word, text, ready) {
  let unread = true;
  const read = () => {
    unread = false;
    say(text);
  };
  showRiddleText(text, word);
  $('replay').onclick = read;
  if (ready) ready.then(() => unread && read());
  else read();

  return new Promise((resolve) => {
    const box = $('choices');
    box.className = '';
    box.replaceChildren(...pickChoices(word, words, state.words).map((w) => {
      const b = document.createElement('button');
      b.className = 'pic';
      b.textContent = w.emoji;
      b.onclick = () => {
        box.className = 'done';
        unread = false;
        const correct = w === word;
        state.words[word.id] = answer(state.words[word.id], correct, isoDate());
        if (!correct) state.perfectRow = 0; // at once, so closing the game mid-race can't rescue the count
        save();
        if (!correct) b.classList.add('wobble');
        box.querySelector(`[data-id="${word.id}"]`).classList.add('right');
        sfx(correct ? 'chime' : 'low');
        resolve(correct);
      };
      b.dataset.id = w.id;
      return b;
    }));
  });
}

// SPEC §11: every word is tappable and spoken; a word with a hint also shows its English for 3 seconds.
function showRiddleText(text, word) {
  // 88px-tall word buttons (SPEC §15) make a long riddle 3 lines tall: smaller text (still over 28px) and
  // pictures (still over 88px) keep everything on the smallest iPad screen.
  $('riddle').classList.toggle('long', text.length > 50);
  $('riddle-text').replaceChildren(...text.split(' ').flatMap((token, i) => {
    const b = document.createElement('button');
    b.className = 'word';
    b.textContent = token;
    b.onclick = () => {
      const clean = token.replace(/[^\p{L}-]/gu, '');
      say(clean);
      const hint = hintFor(clean, word, packs);
      if (!hint) return;
      const before = hintCost(state);
      useHint(state, clean.toLowerCase());
      const cost = hintCost(state) - before;
      save();
      showHintCount();
      showBubble(b, hint, cost);
    };
    return i ? [' ', b] : [b];
  }));
}

// Free hints left (3 to 0), then the Sterntaler this race's hints have cost so far (−1, −2, …).
function showHintCount() {
  const hintsPaid = hintCost(state);
  const left = Math.max(0, FREE_HINTS - state.hintsUsed.length);
  $('hints').classList.toggle('paid', hintsPaid > 0);
  $('hint-bulb').innerHTML = hintsPaid ? ICONS.hintPaid : ICONS.hint;
  $('hint-n').textContent = hintsPaid ? '−' + hintsPaid : left;
  $('hints').setAttribute('aria-label', hintsPaid ? ui.hintsPaid.replace('{n}', hintsPaid) : ui.hintsLeft.replace('{n}', left));
}

let bubbleTimer;
function showBubble(el, text, cost) {
  const r = el.getBoundingClientRect();
  Object.assign($('bubble'), { textContent: text, hidden: false });
  if (cost) $('bubble').insertAdjacentHTML('beforeend', ` · −${cost} ${COIN}`);
  Object.assign($('bubble').style, { left: r.left + r.width / 2 + 'px', top: r.top - 8 + 'px' });
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => { $('bubble').hidden = true; }, 3000);
}

start();
