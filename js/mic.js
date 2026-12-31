import { audio } from './sound.js';

// SPEC §12 / CLAUDE.md: recordings are kept in memory only, never stored and never sent.
let off = !(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
const START_WAIT = 3000; // longest wait for the microphone to warm up, so it can never block the race
const TAIL = 500; // ms recorded after the countdown, so the end of his word isn't clipped
let stream = null; // open only from after the spoken word to the end of the recording

// Opening the microphone restarts the iPad's sound hardware: for a while a "running" recording holds only digital silence
// (exact zeros, which a live microphone never gives). Resolves once sound has flowed without a break for a moment.
async function soundFlows(stream) {
  await audio().resume();
  const mic = audio().createMediaStreamSource(stream), meter = audio().createAnalyser(), wave = new Float32Array(meter.fftSize);
  mic.connect(meter);
  try {
    for (let live = 0, tries = START_WAIT / 50; live < 5 && tries > 0; tries--) {
      await new Promise((r) => setTimeout(r, 50));
      meter.getFloatTimeDomainData(wave);
      live = wave.some((v) => v) ? live + 1 : 0;
    }
  } finally {
    mic.disconnect();
  }
}

// Call before "Say it!" appears. Asks for the microphone (the iPad may show its permission prompt) and warms it up, so that his tap
// can record at once. Resolves with { woke (ms the warm-up took) }, or null if the microphone is denied or unavailable:
// the rest of this launch then goes straight to "Say it out loud!" instead of asking again.
export async function openMic(flows = soundFlows) {
  if (off) return null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    off = true;
    return null;
  }
  const from = performance.now();
  // If sound can't be measured, the longest wait applies.
  await Promise.race([flows(stream).catch(() => new Promise(() => {})), new Promise((r) => setTimeout(r, START_WAIT))]);
  return { woke: performance.now() - from };
}

// Records at once, for `ms` and a little longer. Resolves with the recording, or null if it failed.
export async function record(ms) {
  try {
    const rec = new MediaRecorder(stream), chunks = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    const stopped = new Promise((r) => { rec.onstop = rec.onerror = r; });
    rec.start();
    setTimeout(() => rec.state !== 'inactive' && rec.stop(), ms + TAIL);
    await stopped;
    return chunks.length ? new Blob(chunks, { type: rec.mimeType }) : null;
  } catch {
    off = stream.active; // a microphone the iPad closed meanwhile (e.g. it went to sleep) may work again next time
    return null;
  }
}

// Call when the recording is done. Also turns the iPad's microphone indicator off.
export function closeMic() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
}
