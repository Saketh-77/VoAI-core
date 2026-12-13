// What starts, repeats or stops a path check (obstacle-alerts D4). Whole sentences only, compared after clean(),
// so no sentence the core understood before this change is taken. The model is not involved.
// The sentences are in the reply text ('pathphrase.*'): English and romanised forms are always loaded, and each
// language's own script comes with its reply text, loaded once the user speaks that language.
import { clean } from './intent.js';
import { TEMPLATES } from './templates.js';

const EVERYWHERE = { 'pathphrase.look': 'look', 'pathphrase.walk_on': 'walk_on', 'pathphrase.walk_off': 'walk_off' };
const ON_PATH = { 'pathphrase.again': 'look' }; // only on the path screen, where "check again" can mean nothing else (D3)
const built = new WeakMap();

const phrases = (table, key) => String(table[key] ?? '').split('|').map(clean).filter(Boolean);
function tablesOf(table) {
  if (!built.has(table)) {
    const map = (keys) => new Map(Object.entries(keys).flatMap(([key, mode]) => phrases(table, key).map((p) => [p, mode])));
    built.set(table, { everywhere: map(EVERYWHERE), here: map(ON_PATH) });
  }
  return built.get(table);
}

// 'look', 'walk_on', 'walk_off' or null.
export function pathRequest(text, screen) {
  const t = clean(text);
  if (!t) return null;
  for (const table of Object.values(TEMPLATES)) {
    const { everywhere, here } = tablesOf(table);
    const mode = everywhere.get(t) ?? (screen === 'path' ? here.get(t) : undefined);
    if (mode) return mode;
  }
  return null;
}

// Every path sentence in a language's reply text, for tests.
export const pathPhrases = (table) => [...Object.keys(EVERYWHERE), ...Object.keys(ON_PATH)].flatMap((key) => String(table[key] ?? '').split('|'));
