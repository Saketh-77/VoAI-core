// Speakers feed the microphone. Words that are mostly what the app is saying are its own echo.
import { clean, parseCommand } from './intent.js';

export function isEcho(heard, speaking) {
  // The app never says only "stop": heard alone it is the person, even while a sentence with that word is read.
  if (parseCommand(heard) === 'stop') return false;
  const words = clean(heard).split(' ').filter(Boolean);
  const own = new Set(clean(speaking).split(' ').filter(Boolean));
  if (!words.length || !own.size) return false;
  return words.filter((w) => own.has(w)).length / words.length >= 0.7;
}
