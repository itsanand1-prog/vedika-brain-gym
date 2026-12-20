// Read-aloud with the browser's Web Speech API (Indian English voice where available).
let voice = null;
let enabled = localStorage.getItem('vbg_voice') !== 'off';

function pickVoice() {
  const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
  voice = vs.find((v) => /en[-_]IN/i.test(v.lang)) || vs.find((v) => /^en/i.test(v.lang)) || null;
}
if (window.speechSynthesis) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}

export const speechAvailable = () => !!window.speechSynthesis;
export const voiceOn = () => enabled && speechAvailable();
export function setVoice(on) { enabled = on; localStorage.setItem('vbg_voice', on ? 'on' : 'off'); if (!on) stop(); }
export function stop() { if (window.speechSynthesis) speechSynthesis.cancel(); }

/** Speak text. Resolves when finished (or at once if speech is off or missing). */
export function say(text, { rate = 0.95, force = false } = {}) {
  return new Promise((res) => {
    if (!(force ? speechAvailable() : voiceOn()) || !text) return res();
    const u = new SpeechSynthesisUtterance(String(text).replace(/_+/g, ' blank '));
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : 'en-IN';
    u.rate = rate;
    let done = false;
    const fin = () => { if (!done) { done = true; res(); } };
    u.onend = fin; u.onerror = fin;
    setTimeout(fin, 1500 + String(text).length * 120); // safety net for engines that never fire onend
    speechSynthesis.speak(u);
  });
}
