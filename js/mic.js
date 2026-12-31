import { audio } from './sound.js';

// SPEC §12 / CLAUDE.md: recordings are kept in memory only, never stored and never sent.
let off = !(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
export const micOff = () => off;
const START_WAIT = 3000; // longest wait for the microphone, so it can never block the race
const LEAD = 300, TAIL = 500; // ms kept before the countdown and recorded after it, so his word isn't clipped at either end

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

// Asks for the microphone (the iPad may show its permission prompt), records for `ms`, and resolves with
// { blob, keep (seconds worth playing, from the end), woke (ms the microphone needed) }, or null if the microphone is denied or
// unavailable. After one failure the rest of this launch skips straight to "Say it out loud!" instead of asking again.
// onStart fires when his voice is really being recorded, so the countdown is honest and he gets the full time.
export async function record(ms, onStart, flows = soundFlows) {
  if (off) return null;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream), chunks = [], from = performance.now();
    rec.ondataavailable = (e) => chunks.push(e.data);
    const stopped = new Promise((r) => { rec.onstop = rec.onerror = r; });
    const began = new Promise((r) => { rec.onstart = r; });
    rec.start();
    // If sound can't be measured, the longest wait applies.
    const live = Promise.all([began, flows(stream)]).catch(() => new Promise(() => {}));
    await Promise.race([live, stopped, new Promise((r) => setTimeout(r, START_WAIT))]);
    const woke = performance.now() - from;
    onStart();
    setTimeout(() => rec.state !== 'inactive' && rec.stop(), ms + TAIL);
    await stopped;
    return chunks.length ? { blob: new Blob(chunks, { type: rec.mimeType }), keep: (LEAD + ms + TAIL) / 1000, woke } : null;
  } catch {
    off = true;
    return null;
  } finally {
    stream?.getTracks().forEach((t) => t.stop()); // turns the iPad's microphone indicator off
  }
}
