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

// speechSynthesis queues utterances itself, so speech never overlaps (SPEC §13).
export function speak(text, rate = 0.8) {
  const voice = germanVoice();
  if (!voice) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = rate;
  speechSynthesis.speak(u);
  return true;
}
