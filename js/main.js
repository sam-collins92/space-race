import { VERSION } from './version.js';
import { loadJSON } from './content.js';
import { speak, germanVoice } from './voice.js';

const $ = (id) => document.getElementById(id);

if ('serviceWorker' in navigator) {
  // updateViaCache 'none' so an online launch always sees a new sw.js (STAGES: updates within one relaunch).
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}

async function start() {
  $('version').textContent = 'v' + VERSION;
  let ui;
  try {
    ui = await loadJSON('content/ui-en.json');
  } catch {
    $('status').textContent = 'Error: content/ui-en.json'; // the UI text itself is missing, so nothing to translate with
    return;
  }
  for (const el of document.querySelectorAll('[data-ui]')) el.textContent = ui[el.dataset.ui];

  let pack;
  try {
    pack = await loadJSON('content/de/pack1.json');
  } catch {
    $('status').textContent = ui.contentError;
    return;
  }
  $('status').textContent = ui.wordsLoaded.replace('{n}', pack.words.length);

  const voiceNote = () => { $('voice-note').textContent = germanVoice() ? '' : ui.noGermanVoice; };
  if ('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', voiceNote);
  // Safari fills the voice list late, so wait a moment before declaring "no German voice".
  setTimeout(voiceNote, 1500);

  $('test-voice').disabled = false;
  $('test-voice').addEventListener('click', () => {
    if (!speak(pack.briefing[0].de)) voiceNote();
  });
}

start();
