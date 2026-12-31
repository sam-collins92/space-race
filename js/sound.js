// SPEC §16: effects made with Web Audio, no sound files, never over German speech.
let ctx;
export const audio = () => (ctx ??= new (window.AudioContext || window.webkitAudioContext)());

const tone = (freq, at, dur, vol = 0.15, type = 'sine') => {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type;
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

const SOUNDS = {
  plink: () => { tone(1568, 0, 0.15, 0.1); tone(2093, 0.08, 0.3, 0.1); }, // coin
  chime: () => { tone(880, 0, 0.35); tone(1320, 0.12, 0.45); }, // correct
  low: () => tone(196, 0, 0.4, 0.12), // wrong: soft, never harsh
  sputter: () => [0, 0.1, 0.18, 0.3, 0.38].forEach((at, i) => tone(110 - i * 8, at, 0.08, 0.08, 'triangle')),
  whoosh,
};

// Called from taps, which is what lets iPad Safari start audio.
export function sfx(name) {
  if ('speechSynthesis' in window && speechSynthesis.speaking) return;
  try {
    audio().resume();
    SOUNDS[name]();
  } catch {} // sound is a nice-to-have; the game carries on without it
}

// Call from a tap: iPad Safari only lets the audio engine start from one.
export function unlockAudio() {
  try { audio().resume(); } catch {}
}

// His Funkspruch recording goes through the same audio engine, which, once unlocked by a tap,
// may play later without a new one (a plain <audio> element after a 3-second recording may be blocked).
// Plays only the last `keep` seconds: before that the microphone was still waking up. Returns the decoded recording.
export async function playBlob({ blob, keep }) {
  try {
    await audio().resume();
    const src = ctx.createBufferSource();
    src.buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
    src.connect(ctx.destination);
    await new Promise((r) => { src.onended = r; src.start(0, Math.max(0, src.buffer.duration - keep)); });
    return src.buffer;
  } catch {} // a recording that won't play must never stop the race
}
