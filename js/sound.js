// SPEC §16: effects made with Web Audio, no sound files, never over German speech.
let ctx;

const tone = (freq, at, dur, vol = 0.15) => {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur);
};

function whoosh() {
  const len = ctx.sampleRate * 0.5, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
  f.type = 'bandpass';
  f.frequency.setValueAtTime(400, t);
  f.frequency.exponentialRampToValueAtTime(2500, t + 0.4);
  g.gain.value = 0.35;
  src.buffer = buf;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start();
}

// shortcut: plink (coins) and sputter (hits) are added in Stages 5–6, when those moments exist.
const SOUNDS = {
  chime: () => { tone(880, 0, 0.35); tone(1320, 0.12, 0.45); }, // correct
  low: () => tone(196, 0, 0.4, 0.12), // wrong: soft, never harsh
  whoosh,
};

// Called from taps, which is what lets iPad Safari start audio.
export function sfx(name) {
  if ('speechSynthesis' in window && speechSynthesis.speaking) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume();
    SOUNDS[name]();
  } catch {} // sound is a nice-to-have; the game carries on without it
}
