// SPEC §12 / CLAUDE.md: recordings are kept in memory only, never stored and never sent.
let off = !(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
export const micOff = () => off;
const START_WAIT = 3000;

// Asks for the microphone (the iPad may show its permission prompt), records for `ms`, and resolves
// with the recording, or null if the microphone is denied or unavailable. After one failure the rest
// of this launch skips straight to "Say it out loud!" instead of asking again.
// The iPad's microphone needs a moment to wake up after start(). onStart and the `ms` only begin once the recorder reports
// that it is recording, so the countdown is honest and he gets the full time.
export async function record(ms, onStart) {
  if (off) return null;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream), chunks = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    const stopped = new Promise((r) => { rec.onstop = rec.onerror = r; });
    const began = new Promise((r) => {
      rec.onstart = r;
      setTimeout(r, START_WAIT); // a missing report must never block the race
    });
    rec.start();
    await Promise.race([began, stopped]);
    onStart();
    setTimeout(() => rec.state !== 'inactive' && rec.stop(), ms);
    await stopped;
    return chunks.length ? new Blob(chunks, { type: rec.mimeType }) : null;
  } catch {
    off = true;
    return null;
  } finally {
    stream?.getTracks().forEach((t) => t.stop()); // turns the iPad's microphone indicator off
  }
}
