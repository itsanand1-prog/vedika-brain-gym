// Read-aloud with the browser's Web Speech API (Indian English voice where available).
let voice = null, hiVoice = null;
let enabled = localStorage.getItem('vbg_voice') !== 'off';

function pickVoice() {
  const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
  voice = vs.find((v) => /en[-_]IN/i.test(v.lang)) || vs.find((v) => /^en/i.test(v.lang)) || null;
  hiVoice = vs.find((v) => /^hi/i.test(v.lang)) || null;
}
if (window.speechSynthesis) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}
/** True when the device has a Hindi voice for reading aloud. */
export const hindiVoice = () => { if (!hiVoice) pickVoice(); return !!hiVoice; };

export const speechAvailable = () => !!window.speechSynthesis;
export const voiceOn = () => enabled && speechAvailable();
export function setVoice(on) { enabled = on; localStorage.setItem('vbg_voice', on ? 'on' : 'off'); if (!on) stop(); }
export function stop() { if (window.speechSynthesis) speechSynthesis.cancel(); }

/** Speak text. Resolves when finished (or at once if speech is off or missing). */
export function say(text, { rate = 0.95, force = false, lang = 'en' } = {}) {
  return new Promise((res) => {
    if (!(force ? speechAvailable() : voiceOn()) || !text) return res();
    const hi = lang === 'hi';
    if (hi && !hiVoice) pickVoice();
    const u = new SpeechSynthesisUtterance(String(text).replace(/_+/g, hi ? ' खाली जगह ' : ' blank '));
    const v = hi ? hiVoice : voice;
    if (v) u.voice = v;
    u.lang = v ? v.lang : (hi ? 'hi-IN' : 'en-IN');
    u.rate = rate;
    let done = false;
    const fin = () => { if (!done) { done = true; res(); } };
    u.onend = fin; u.onerror = fin;
    setTimeout(fin, 1500 + String(text).length * 120); // safety net for engines that never fire onend
    speechSynthesis.speak(u);
  });
}

/* ---------------------------------------------------- listening ("Say it") --- */
// Chrome's speech recognition sends the recording to Google to turn it into text
// (Prasad's "Say it" questions, 26 Dec 2026; a Parent page switch turns them off).
const Rec = () => window.SpeechRecognition || window.webkitSpeechRecognition || null;
export const listenAvailable = () => !!Rec();
/** Listen once. Resolves with a list of what was heard (best guesses), or [] if nothing. */
export function listen(lang = 'en', ms = 6000) {
  return new Promise((res) => {
    const R = Rec();
    if (!R) return res([]);
    const r = new R();
    r.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    r.interimResults = false; r.maxAlternatives = 5;
    let done = false;
    const fin = (v) => { if (!done) { done = true; try { r.stop(); } catch { /* already stopped */ } res(v); } };
    r.onresult = (e) => { const out = []; for (const x of e.results[0] || []) out.push(x.transcript); fin(out); };
    r.onerror = () => fin([]); r.onend = () => fin([]);
    setTimeout(() => fin([]), ms);
    try { stop(); r.start(); } catch { fin([]); }
  });
}
