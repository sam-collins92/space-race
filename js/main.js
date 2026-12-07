import { VERSION } from './version.js';
import { loadJSON } from './content.js';
import { speak, germanVoice } from './voice.js';
import { isoDate, answer, riddleFor, composeRace, pickChoices } from './engine.js';
import { loadSave, writeSave } from './save.js';

const $ = (id) => document.getElementById(id);

if ('serviceWorker' in navigator) {
  // updateViaCache 'none' so an online launch always sees a new sw.js (STAGES: updates within one relaunch).
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}

const state = loadSave();
let ui, pack;
const say = (text) => speak(text, state.settings.speechRate);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function start() {
  $('version').textContent = 'v' + VERSION;
  try {
    ui = await loadJSON('content/ui-en.json');
  } catch {
    $('status').textContent = 'Error: content/ui-en.json'; // the UI text itself is missing, so nothing to translate with
    return;
  }
  for (const el of document.querySelectorAll('[data-ui]')) el.textContent = ui[el.dataset.ui];
  $('replay').setAttribute('aria-label', ui.replay);

  try {
    pack = await loadJSON('content/de/pack1.json');
  } catch {
    $('status').textContent = ui.contentError;
    return;
  }
  $('status').textContent = ui.wordsLoaded.replace('{n}', pack.words.length);

  const voiceNote = () => { $('voice-note').textContent = germanVoice() ? '' : ui.noGermanVoice; };
  // shortcut: temporary practice button; Stage 3 replaces it with the Race button.
  // Enabled only once the German voice is ready: Safari fills its voice list late after launch, which silenced riddle 1.
  const enablePractice = () => { $('practice').disabled = false; };
  const onVoices = () => { voiceNote(); if (germanVoice()) enablePractice(); };
  if (germanVoice()) enablePractice();
  if ('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', onVoices);
  // No German voice after 1.5 s: show the parent note and let him play with text only.
  setTimeout(() => { voiceNote(); enablePractice(); }, 1500);

  $('test-voice').disabled = false;
  $('test-voice').addEventListener('click', () => say(pack.briefing[0].de).then((ok) => ok || voiceNote()));
  $('practice').addEventListener('click', practice);
}

async function practice() {
  const ids = composeRace(pack.words, state.words, isoDate());
  $('hangar').hidden = true;
  $('riddle').hidden = false;
  for (const id of ids) await askRiddle(pack.words.find((w) => w.id === id));
  $('riddle').hidden = true;
  $('hangar').hidden = false;
}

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
      b.onclick = async () => {
        box.className = 'done';
        const correct = w === word;
        state.words[word.id] = answer(state.words[word.id], correct, isoDate());
        writeSave(state);
        if (!correct) b.classList.add('wobble');
        box.querySelector(`[data-id="${word.id}"]`).classList.add('right');
        await say(word.spoken);
        await wait(800);
        resolve();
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
