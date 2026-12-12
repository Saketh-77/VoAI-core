// The same request about the same label gives the same decision and facts in every language (language-support,
// "Same facts in every language"). Meaning still needs a native speaker.
import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, reading, expired, noExpiry } from '../src/testing.js';
import { TEMPLATES, loadReplyText, formatDate } from '../src/templates.js';
import { numbers } from '../src/agent.js';
import { LANGUAGES } from '../src/language.js';

const LANGS = ['en', 'hi', 'te', 'kn', 'ta', 'ur'];
const REPLY = { en: 'en', hi: 'hi', te: 'te', kn: 'kn', ta: 'ta', ur: 'hi' };
// The words only have to tell the language: the stand-in model chooses the action.
const WORDS = {
  en: 'tell me about this', hi: 'यह क्या है', te: 'ఇది ఏమిటి', kn: 'ಇದು ಏನು', ta: 'இது என்ன', ur: 'یہ کیا ہے',
};

// Every sentence starts with its id, so the sentences and their order can be read back from what was said.
for (const lang of Object.keys(LANGUAGES)) {
  await loadReplyText(lang);
  for (const [id, text] of Object.entries(TEMPLATES[lang])) TEMPLATES[lang][id] = `⟦${id}⟧ ${text}`;
}

// The model returns the same action in every language.
function session(readings) {
  let topic = 'identify';
  const t = setup({ readings, haptics: true, agent: { decide: async () => ({ action: { name: 'read_medicine', args: { topic } } }) } });
  t.ask = async (lang, asked = 'identify', words = WORDS[lang]) => {
    topic = asked;
    const said = t.said.length;
    const cued = t.cues.length;
    await t.hear(words, { sttLang: `${lang}-IN`, probability: 1 });
    const spoken = t.said.slice(said);
    const text = spoken.map((s) => s.text).join(' ');
    const { screen, tone, dial } = t.view();
    return {
      text,
      langs: [...new Set(spoken.map((s) => s.lang))],
      facts: {
        screen, tone, dial: dial ?? null, cues: t.cues.slice(cued).map((c) => c.name),
        ids: [...text.matchAll(/⟦([^⟧]+)⟧/g)].map((m) => m[1]).filter((id) => id !== 'lang.fallback'),
        numbers: numbers(text.replace(/⟦[^⟧]+⟧/g, '')),
      },
    };
  };
  return t;
}

const LABELS = {
  valid: reading(), expired: expired(), 'no expiry': noExpiry(), 'with a dose': reading({ dosage: 'Dosage: 1 tablet' }),
};

test('Languages in a row', async () => {
  const t = session([reading()]);
  for (const lang of LANGS) assert.deepEqual((await t.ask(lang)).langs, [REPLY[lang]], lang);
});

test('Same label, switching back and forth', async () => {
  for (const [label, shown] of Object.entries(LABELS)) {
    for (const topic of ['identify', 'expiry', 'dosage']) {
      const english = await session([shown]).ask('en', topic);
      for (const lang of LANGS) {
        const answer = await session([shown]).ask(lang, topic);
        assert.deepEqual(answer.facts, english.facts, `${label}, ${topic}, ${lang}`);
        assert.equal(answer.text.includes('Dolo 650'), english.text.includes('Dolo 650'), `name, ${label}, ${topic}, ${lang}`);
        if (answer.facts.ids.includes('expiry.date')) {
          assert.ok(answer.text.includes(formatDate(shown.expiry, REPLY[lang])), `${label}, ${topic}, ${lang}: ${answer.text}`);
        }
      }
    }
  }
  const one = session([expired()]);
  const first = await one.ask('en', 'expiry');
  for (const lang of ['hi', 'te', 'en', 'ta', 'ur', 'kn', 'en']) {
    assert.deepEqual((await one.ask(lang, 'expiry')).facts, first.facts, `switching to ${lang}`);
  }
});

test('New label, new language', async () => {
  const crocin = reading({ name: 'Crocin', expiry: { year: 2028, month: 5, day: null } });
  const t = session([reading(), crocin]);
  await t.ask('en');
  const next = await t.ask('te');
  assert.match(next.text, /Crocin/);
  assert.doesNotMatch(next.text, /Dolo|2027/, next.text);
});

test('No voice, then a new strip', async () => {
  const t = session([reading(), reading({ name: 'Crocin' })]);
  assert.match((await t.ask('ur')).text, /⟦lang\.fallback⟧/);
  const next = await t.ask('ur');
  assert.match(next.text, /Crocin/);
  assert.doesNotMatch(next.text, /⟦lang\.fallback⟧/);
});

test('Mixed speech', async () => {
  const t = session([reading()]);
  for (const [lang, words] of [['hi', 'यह tablet की expiry क्या है'], ['te', 'ఈ tablet expiry ఎప్పుడు']]) {
    assert.deepEqual((await t.ask(lang, 'expiry', words)).langs, [lang], words);
  }
});

const EMERGENCY = {
  en: 'I cannot breathe', hi: 'मुझे सांस नहीं आ रही', te: 'నాకు ఊపిరి ఆడటం లేదు', kn: 'ನನಗೆ ಉಸಿರಾಡಲು ಆಗುತ್ತಿಲ್ಲ',
  bn: 'আমার শ্বাসকষ্ট হচ্ছে', gu: 'મને હાર્ટ એટેક આવ્યો', ml: 'എനിക്ക് ശ്വാസംമുട്ട്', mr: 'मला हृदयाघात झाला',
  od: 'ମୋର ମୂର୍ଚ୍ଛା ଲାଗୁଛି', pa: 'ਮੈਨੂੰ ਦਿਲ ਦਾ ਦੌਰਾ ਪੈ ਰਿਹਾ ਹੈ', ta: 'எனக்கு மூச்சுவிட முடியவில்லை',
};

test('Emergency without the model', async () => {
  for (const [lang, words] of Object.entries(EMERGENCY)) {
    const t = setup();
    await t.hear(words, { sttLang: `${lang}-IN`, probability: 1 });
    assert.deepEqual(t.dialled, ['108'], lang);
    assert.ok(t.said[0].text.includes('108') || t.view().tone === 'emergency', lang);
    assert.equal(t.said[0].lang, lang);
  }
});
