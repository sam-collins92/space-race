// SPEC §13: best de-DE voice ("Enhanced"/"Premium"), then any de-DE, then any de-*.
export function pickVoice(voices) {
  const lang = (v) => v.lang.replace('_', '-').toLowerCase();
  const deDE = voices.filter((v) => lang(v) === 'de-de');
  return deDE.find((v) => /enhanced|premium/i.test(v.name))
    || deDE[0]
    || voices.find((v) => lang(v).startsWith('de'))
    || null;
}

export function germanVoice() {
  return 'speechSynthesis' in window ? pickVoice(speechSynthesis.getVoices()) : null;
}

// Safari fills its voice list late after launch (sometimes seconds), and doesn't always say so with
// 'voiceschanged', so poll. Resolves true once a German voice is there, false after `ms` without one.
export function voiceReady(ms = 10000) {
  const end = Date.now() + ms;
  return new Promise((r) => (function poll() {
    if (germanVoice()) r(true);
    else if (Date.now() > end) r(false);
    else setTimeout(poll, 200);
  })());
}

// iPad Safari won't speak until a tap has started speech once; this says whether anything has played yet.
let started = false;
export const hasSpoken = () => started;

// Must run inside a tap: a silent utterance is enough for the iPad to allow speech from then on.
export function unlockSpeech() {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  speechSynthesis.speak(u);
}

// speechSynthesis queues utterances itself, so speech never overlaps (SPEC §13).
// Resolves when this utterance has finished (false at once if there is no German voice).
export function speak(text, rate = 0.8) {
  const voice = germanVoice();
  if (!voice) return Promise.resolve(false);
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = rate;
    // Safari sometimes skips onend; the timers stop the game from waiting forever.
    const done = () => { clearTimeout(timer); resolve(true); };
    let timer = setTimeout(done, 30000);
    u.onstart = () => { started = true; clearTimeout(timer); timer = setTimeout(done, 3000 + text.length * 150); };
    u.onend = u.onerror = done;
    speechSynthesis.speak(u);
  });
}
