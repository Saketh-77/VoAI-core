// What starts, repeats or stops a path check (obstacle-alerts D4). Whole sentences only, compared after clean(),
// so no sentence the core understood before this change is taken. The model is not involved.
import { clean } from './intent.js';

const PHRASES = {
  look: [
    "what's ahead", 'what is ahead', 'whats ahead', 'anything ahead', 'is anything ahead', 'anything in my way',
    'is anything in my way', "what's in my way", 'what is in my way', 'check the path', 'check my path', 'check path',
    'आगे क्या है', 'aage kya hai', 'age kya hai', 'रास्ता देखो', 'rasta dekho', 'मेरे रास्ते में क्या है',
    'mundu emundi', 'mundu emundhi', 'దారి చూడు', 'daari chudu', 'dari chudu',
    'munde enide', 'ದಾರಿ ನೋಡು', 'daari nodu',
    'সামনে কী আছে', 'সামনে কি আছে', 'આગળ શું છે', 'മുന്നിൽ എന്താണ്', 'पुढे काय आहे',
    'ଆଗରେ କଣ ଅଛି', 'ਅੱਗੇ ਕੀ ਹੈ', 'முன்னால் என்ன இருக்கிறது', 'முன்னால் என்ன',
  ],
  walk_on: [
    'start walking mode', 'open walking mode', 'walking mode on', 'turn on walking mode', 'switch on walking mode',
    'walking mode', 'वॉकिंग मोड चालू करो', 'walking mode chalu karo', 'चलने का मोड चालू करो',
    'నడక మోడ్ ఆన్ చేయి', 'walking mode on cheyyi', 'ನಡಿಗೆ ಮೋಡ್ ಆನ್ ಮಾಡು', 'walking mode on maadu',
    'হাঁটার মোড চালু করো', 'ચાલવાનો મોડ ચાલુ કરો', 'നടത്ത മോഡ് ഓണാക്കുക', 'चालण्याचा मोड सुरू करा',
    'ଚାଲିବା ମୋଡ୍ ଚାଲୁ କର', 'ਤੁਰਨ ਵਾਲਾ ਮੋਡ ਚਾਲੂ ਕਰੋ', 'நடை பயன்முறையை இயக்கு',
  ],
  walk_off: [
    'stop walking mode', 'walking mode off', 'turn off walking mode', 'switch off walking mode', 'close walking mode',
    'exit walking mode', 'वॉकिंग मोड बंद करो', 'walking mode band karo', 'चलने का मोड बंद करो',
    'నడక మోడ్ ఆఫ్ చేయి', 'walking mode off cheyyi', 'ನಡಿಗೆ ಮೋಡ್ ಆಫ್ ಮಾಡು', 'walking mode off maadu',
    'হাঁটার মোড বন্ধ করো', 'ચાલવાનો મોડ બંધ કરો', 'നടത്ത മോഡ് ഓഫാക്കുക', 'चालण्याचा मोड बंद करा',
    'ଚାଲିବା ମୋଡ୍ ବନ୍ଦ କର', 'ਤੁਰਨ ਵਾਲਾ ਮੋਡ ਬੰਦ ਕਰੋ', 'நடை பயன்முறையை அணை',
  ],
};
// Only on the path screen, where "check again" can mean nothing else (D3).
const HERE = {
  look: ['check again', 'look again', 'again', 'once more', 'फिर से देखो', 'phir se dekho', 'మళ్ళీ చూడు', 'malli chudu', 'ಮತ್ತೆ ನೋಡು', 'matte nodu'],
};

const table = (lists) => new Map(Object.entries(lists).flatMap(([mode, phrases]) => phrases.map((p) => [clean(p), mode])));
const EVERYWHERE = table(PHRASES);
const ON_PATH = table(HERE);

// 'look', 'walk_on', 'walk_off' or null.
export function pathRequest(text, screen) {
  const t = clean(text);
  if (!t) return null;
  return EVERYWHERE.get(t) ?? (screen === 'path' ? ON_PATH.get(t) ?? null : null);
}

export const PATH_PHRASES = PHRASES;
