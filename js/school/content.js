// School content: kept out of the public repository (it is drawn from NCERT books for
// private study). The data script sends it only after a PIN sign-in; this browser keeps
// a copy until the version changes.
import { schoolContent } from '../api.js';
import { indexContent } from './engine.js';

const CKEY = 'vbg_school';
let IX = null;

function cached() { try { return JSON.parse(localStorage.getItem(CKEY) || 'null'); } catch (e) { return null; } }

/** Loads (and caches) the content. Returns the index, or null when none is loaded yet. */
export async function loadSchool() {
  const c = cached();
  if (IX && c && IX.version === c.version) return IX;
  try {
    const r = await schoolContent(c ? c.version : '');
    if (r && r.ok && r.content) {
      const content = typeof r.content === 'string' ? JSON.parse(r.content) : r.content;
      try { localStorage.setItem(CKEY, JSON.stringify({ version: content.version || r.version || '', content })); } catch (e) { /* storage full: keep in memory */ }
      IX = indexContent(content);
      return IX;
    }
  } catch (e) { /* offline: fall back to the copy here */ }
  if (c && c.content && (!IX || IX.version !== c.version)) IX = indexContent(c.content);
  return IX;
}
export const schoolIndex = () => IX;
export function setSchoolForTests(content) { IX = indexContent(content); return IX; }
