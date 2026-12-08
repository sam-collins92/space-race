import { VERSION } from './version.js';
import { loadJSON } from './content.js';
import { speak, germanVoice, voiceReady, hasSpoken } from './voice.js';
import { isoDate, answer, riddleFor, composeRace, pickChoices, speakingSlots, RACE_LEN } from './engine.js';
import { loadSave, writeSave } from './save.js';
import { rivalP, place, canRace, countRace, myRocket, pickRivals, SPEAK_REWARD } from './race.js';
import { DEFS, CODE_ROCKETS, rocketSVG, MISSION_CONTROL, SCENES, addFill } from './art.js';
import { sfx, unlockAudio, playBlob } from './sound.js';
import { record, micOff } from './mic.js';

const $ = (id) => document.getElementById(id);

if ('serviceWorker' in navigator) {
  // updateViaCache 'none' so an online launch always sees a new sw.js (STAGES: updates within one relaunch).
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}

const state = loadSave();
let ui, pack, drawings = [], mine;
const say = (text) => speak(text, state.settings.speechRate);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const tapped = (el) => new Promise((r) => { el.onclick = () => r(); });
const show = (id) => { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; };

// His drawings that are actually uploaded; a missing file simply isn't offered (SPEC §15).
const loadDrawings = () => Promise.all([1, 2, 3, 4, 5, 6].map((n) => new Promise((r) => {
  const img = new Image();
  img.onload = () => {
    try { addFill('rocket-' + n, img); } catch {} // without its fill the rocket is still shown, just hollow
    r('rocket-' + n);
  };
  img.onerror = () => r(null);
  img.src = `art/rockets/rocket-${n}.png`;
}))).then((ids) => ids.filter(Boolean));

async function start() {
  $('version').textContent = 'v' + VERSION;
  document.body.insertAdjacentHTML('beforeend', DEFS);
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

  try {
    pack = await loadJSON('content/de/pack1.json');
  } catch {
    show('hangar');
    $('status').textContent = ui.contentError;
    return;
  }
  $('status').textContent = ui.wordsLoaded.replace('{n}', pack.words.length);
  drawings = await loadDrawings();
  mine = myRocket(state.rocket, drawings, CODE_ROCKETS);

  $('race').onclick = race;
  $('choose-btn').onclick = chooseScreen;
  $('choose-back').onclick = showHangar;
  $('to-hangar').onclick = showHangar;

  // Don't keep him waiting long for a slow voice; the briefing speaks each line as soon as the voice is there.
  await Promise.race([voiceReady(), wait(1500)]);
  voiceNote();
  voiceReady().then(voiceNote);
  if (state.briefingSeen) showHangar();
  else briefing();
}

function voiceNote() { $('voice-note').textContent = germanVoice() ? '' : ui.noGermanVoice; }

function showHangar() {
  $('my-rocket').innerHTML = rocketSVG(mine, 'cyan');
  const ok = canRace(state.racesToday, state.settings.racesPerDay, isoDate());
  $('race').disabled = !ok;
  $('race-icon').textContent = ok ? '🚀' : '🔋';
  $('race-label').textContent = ok ? ui.race : ui.recharging;
  $('race-sub').hidden = ok;
  show('hangar');
}

// SPEC §3: shown once. Pictures follow the 6 briefing lines of pack1.json in order.
async function briefing() {
  const [a, b] = pickRivals(mine, drawings, CODE_ROCKETS);
  const pics = [
    MISSION_CONTROL,
    rocketSVG(mine, 'cyan'),
    rocketSVG(a, 'magenta') + rocketSVG(b, 'amber'),
    '<span class="emoji">👆</span>',
    `<div class="flying">${rocketSVG(mine, 'cyan')}</div>`,
    '<span class="emoji">🏁</span>',
  ];
  show('briefing');
  let current;
  for (const [i, line] of pack.briefing.entries()) {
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
  writeSave(state);
  showHangar();
}

function chooseScreen() {
  $('choose-msg').textContent = '';
  const cards = [...drawings, ...CODE_ROCKETS].map((id) => {
    const b = document.createElement('button');
    b.className = 'rocket-card' + (id === mine ? ' picked' : '');
    b.innerHTML = rocketSVG(id, 'cyan');
    b.onclick = () => {
      mine = state.rocket = id;
      writeSave(state);
      for (const c of cards) c.classList.toggle('picked', c === b);
      $('choose-msg').textContent = ui.rocketPicked;
      b.classList.remove('boost');
      void b.offsetWidth; // restart the colour-offset animation on a second tap
      b.classList.add('boost');
      comic('ZISCH!', $('choose'));
      sfx('whoosh');
    };
    return b;
  });
  $('rockets').replaceChildren(...cards);
  show('choose');
}

async function race() {
  const today = isoDate();
  if (!canRace(state.racesToday, state.settings.racesPerDay, today)) return;
  const ids = composeRace(pack.words, state.words, today);
  const speakAt = speakingSlots(ids, state.words);
  const [a, b] = pickRivals(mine, drawings, CODE_ROCKETS);
  const racers = [[mine, 'cyan'], [a, 'magenta'], [b, 'amber']].map(([rocket, color]) => {
    const el = document.createElement('div');
    el.className = 'lane ' + color;
    el.innerHTML = `<div class="racer"><div class="bob">${rocketSVG(rocket, color, true)}</div></div>`;
    return { el, dist: 0 };
  });
  $('planets').innerHTML = SCENES[Math.floor(Math.random() * SCENES.length)];
  $('lanes').replaceChildren(...racers.map((r) => r.el));
  draw(racers);
  show('race-screen');

  const me = racers[0];
  let streak = 0;
  for (const [i, id] of ids.entries()) {
    $('finish').classList.toggle('near', i >= RACE_LEN - 3);
    const word = pack.words.find((w) => w.id === id);
    const correct = await askRiddle(word);
    if (correct) me.dist++;
    for (const r of racers.slice(1)) if (Math.random() < rivalP(r.dist, me.dist)) r.dist++;
    streak = correct ? streak + 1 : 0;
    await wait(450); // let the effect sound finish before German speech (SPEC §16)
    draw(racers);
    if (streak && streak % 3 === 0) comic('SUPER!', $('track'));
    if (speakAt.has(i)) await funkspruch(word); // it speaks the answer itself
    else await say(word.spoken);
    await wait(900);
  }
  // Race over: the rockets fly over the finish line in finishing order (ties: his first), then Results.
  for (const r of [...racers].sort((x, y) => y.dist - x.dist || (y === me) - (x === me))) {
    r.el.firstChild.style.left = '115%';
    surge(r.el.firstChild);
    await wait(450);
  }
  await wait(1000);
  state.racesToday = countRace(state.racesToday, today);
  writeSave(state);
  results(place(me.dist, racers.slice(1).map((r) => r.dist)));
}

// Nose at 13% at the start, on the finish line (90%) after 12 steps; further steps stay on the line.
// A rocket that moved gets a burst of flame while it glides forward.
function draw(racers) {
  for (const r of racers) {
    const el = r.el.firstChild;
    el.style.left = 13 + (77 * Math.min(r.dist, RACE_LEN)) / RACE_LEN + '%';
    if (r.dist !== r.shown) surge(el);
    r.shown = r.dist;
  }
}

function surge(el) {
  el.classList.remove('surge');
  void el.offsetWidth; // restart the animation if it moves twice in a row
  el.classList.add('surge');
}

function results(p) {
  $('medal').textContent = ['🥇', '🥈', '🥉'][p - 1];
  $('place').textContent = ui.places[p - 1];
  $('result-rocket').innerHTML = rocketSVG(mine, 'cyan');
  show('results');
  sfx('chime');
}

// SPEC §12. Required: the only way on is Weiter, which appears once the step is done.
async function funkspruch(word) {
  const hear = () => say(word.spoken);
  Object.assign($('funk-art'), { textContent: word.article, className: 'art ' + word.article, hidden: !word.article });
  $('funk-noun').textContent = word.word;
  $('funk-emoji').textContent = word.emoji;
  $('funk-replay').onclick = hear;
  for (const id of ['funk-mic', 'funk-ring', 'funk-aloud', 'funk-replay', 'funk-done']) $(id).hidden = true;
  $('funk').hidden = false;
  await hear();

  let rec = null;
  if (!micOff()) {
    $('funk-mic').hidden = false;
    await tapped($('funk-mic'));
    unlockAudio();
    $('funk-mic').hidden = true;
    rec = await record(3000, countdown);
    $('funk-ring').hidden = true;
  }
  if (rec) {
    const both = async () => { await hear(); await playBlob(rec); };
    await both();
    state.balance += SPEAK_REWARD;
    writeSave(state);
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
function askRiddle(word) {
  const text = riddleFor(word, state.words[word.id]).de;
  showRiddleText(text);
  $('replay').onclick = () => say(text);
  say(text);

  return new Promise((resolve) => {
    const box = $('choices');
    box.className = '';
    box.replaceChildren(...pickChoices(word, pack.words, state.words).map((w) => {
      const b = document.createElement('button');
      b.className = 'pic';
      b.textContent = w.emoji;
      b.onclick = () => {
        box.className = 'done';
        const correct = w === word;
        state.words[word.id] = answer(state.words[word.id], correct, isoDate());
        writeSave(state);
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

// SPEC §11: every word is tappable; hint words (not taught words) also show their English for 3 seconds.
function showRiddleText(text) {
  const taught = new Set(pack.words.map((w) => w.word.toLowerCase()));
  $('riddle-text').replaceChildren(...text.split(' ').flatMap((token, i) => {
    const b = document.createElement('button');
    b.className = 'word';
    b.textContent = token;
    b.onclick = () => {
      const clean = token.replace(/[^\p{L}-]/gu, '');
      say(clean);
      const hint = pack.hints[clean.toLowerCase()];
      if (hint && !taught.has(clean.toLowerCase())) showBubble(b, hint);
    };
    return i ? [' ', b] : [b];
  }));
}

let bubbleTimer;
function showBubble(el, text) {
  const r = el.getBoundingClientRect();
  Object.assign($('bubble'), { textContent: text, hidden: false });
  Object.assign($('bubble').style, { left: r.left + r.width / 2 + 'px', top: r.top - 8 + 'px' });
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => { $('bubble').hidden = true; }, 3000);
}

start();
