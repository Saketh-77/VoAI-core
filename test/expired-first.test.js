// An expired warning comes before everything except a call for help (safety-rules "Expired warning").
import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, reading, expired, GOOD_QUALITY } from '../src/testing.js';

const WARNING = /^Warning: this has expired\. Please do not take it\./;
const OLD = () => expired({ name: 'Cetzine', ingredient: 'cetirizine' });
const printed = (label) => ({ ...label, texts: [{ text: label.name, size: 60 }] });

// The person swaps the strip: every read after `swap()` sees the other one.
function swapping(first, second, options = {}) {
  const t = setup(options);
  let strip = first;
  t.ports.capture = async () => (t.advance(2000), { reading: strip, quality: GOOD_QUALITY });
  return { t, swap: () => { strip = second; } };
}
const answer = (t) => t.said[0].text;

test('Swapped strip and a yes', async () => {
  const { t, swap } = swapping(reading(), OLD());
  await t.hear('When does it expire?'); // ends by offering the name
  swap();
  t.clear();
  await t.hear('yes');
  assert.match(answer(t), WARNING);
});

test('Swapped strip and a count', async () => {
  for (const counts of [[{ count: 6 }], [{ count: 6 }, { count: 4 }], [{ count: 6 }, { count: null }]]) {
    const { t, swap } = swapping(reading(), OLD(), { counts });
    await t.hear('What is this tablet?');
    swap();
    t.clear();
    await t.hear('How many are left?');
    assert.match(t.text(), /Warning: this has expired/, JSON.stringify(counts));
    assert.doesNotMatch(t.text(), /Dolo/, 'nothing of the old strip');
  }
});

test('Swapped strip and the rest of the print', async () => {
  const { t, swap } = swapping(printed(reading()), printed(OLD()));
  await t.hear('What is this tablet?');
  swap();
  t.clear();
  await t.hear('What else is written on it?');
  assert.match(answer(t), WARNING);
});

test('Nothing in front of the warning', async () => {
  const t = setup({ readings: [expired()] });
  await t.hear('blah blah');
  t.clear();
  await t.hear('when does this expire');
  assert.match(answer(t), WARNING);
  assert.match(t.text(), /You said/, 'still said, after the warning');
});

test('A waiting notice does not go first', async () => {
  const t = setup({ readings: [expired()] });
  const say = t.ports.say;
  let release;
  t.ports.say = (text, ...rest) => (release ? say(text, ...rest) : new Promise((resolve) => { release = () => resolve(say(text, ...rest)); }));
  const first = t.hear('what is around me');
  for (let i = 0; i < 5; i += 1) await new Promise(setImmediate);
  for (let i = 0; i < 4; i += 1) await t.hear('when does this expire'); // the fourth is one too many
  release();
  await first;
  const warned = t.said.filter((s) => s.text.includes('Warning: this has expired'));
  assert.ok(warned.length, t.text());
  for (const s of warned) assert.match(s.text, WARNING);
  assert.equal(t.said.filter((s) => s.text.includes('three questions')).length, 1, 'the notice is still said once');
});

test('Swapped strip and a count not yet known', async () => {
  for (const [counts, between] of [[[{ count: null }, { count: 4 }], null], [[{ count: 6 }, { count: 4 }], 'I took one']]) {
    const { t, swap } = swapping(reading(), OLD(), { counts });
    await t.hear('What is this tablet?');
    if (between) await t.hear(between);
    swap();
    t.clear();
    await t.hear('How many are left?');
    assert.match(t.text(), /Warning: this has expired/, `${between}: ${t.text()}`);
    assert.doesNotMatch(t.text(), /Dolo/, 'nothing of the old strip');
  }
});

// ---------- only an emergency cuts the warning off (safety-rules "The expired warning is heard to the end") ----------
const tick = async () => { for (let i = 0; i < 8; i += 1) await new Promise(setImmediate); };
const RISK = /Do you understand the risk\?/;
const count = (t, pattern) => t.said.filter((s) => pattern.test(s.text)).length;

// The warning is being spoken until finish(); stops() counts how often the voice was cut while it was.
function warningSpeaking(t) {
  const say = t.ports.say;
  let done = null;
  let stops = 0;
  t.ports.say = (text, ...rest) => {
    const result = say(text, ...rest);
    if (done || !text.includes('Warning: this has expired')) return result;
    return new Promise((resolve) => { done = (how) => { done = () => {}; resolve(how); }; });
  };
  let speaking = true;
  t.ports.stopSpeaking = () => { if (speaking && done) { stops += 1; done('cancelled'); speaking = false; } };
  return { stops: () => stops, finish: async () => { speaking = false; done('end'); await tick(); } };
}

async function during(words, options = {}) {
  const t = setup({ readings: [expired()], ...options });
  const voice = warningSpeaking(t);
  const first = t.hear('when does this expire');
  await tick();
  for (const said of words) t.hear(said);
  await tick();
  return { t, voice, first };
}

test('Stop waits for the warning', async () => {
  for (const said of ['stop', 'please stop', 'wait', 'रुको', 'start over', 'later']) {
    const { t, voice, first } = await during([said]);
    assert.equal(voice.stops(), 0, said);
    await voice.finish();
    await first;
    assert.equal(count(t, RISK), 0, `${said}: runs as soon as the warning ends`);
  }
});

test('Unwell waits for the warning', async () => {
  const { t, voice, first } = await during(['I feel dizzy', 'stop']);
  assert.equal(voice.stops(), 0);
  await voice.finish();
  await first;
  assert.equal(count(t, /contact a doctor|doctor/i) > 0, true, t.text());
});

test('An emergency cuts the warning', async () => {
  const { t, voice, first } = await during(['I cannot breathe']);
  await first;
  assert.equal(voice.stops(), 1);
  assert.deepEqual(t.dialled, ['108']);
});

test('A held stop does not outlive an emergency', async () => {
  const { t, voice, first } = await during(['stop', 'I cannot breathe']);
  await first;
  await tick();
  assert.equal(voice.stops(), 1);
  assert.equal(count(t, /108/), 1, 'the emergency was said, and the held stop did not replace it');
});

test('Stop while the warning is being worded', async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  let wording = false;
  const agent = { decide: async () => ({ action: { name: 'read_medicine', args: { topic: 'identify' } } }), word: async () => { wording = true; await gate; return null; } };
  const t = setup({ readings: [expired()], agent });
  const first = t.hear('what is this tablet');
  await tick();
  assert.ok(wording, 'the answer is with the model');
  t.hear('stop');
  await tick();
  release();
  await first;
  await tick();
  assert.equal(count(t, /Warning: this has expired/), 1, t.text());
});

test('The repeated warning is heard out too', async () => {
  const t = setup({ readings: [expired()] });
  await t.hear('when does this expire');
  const voice = warningSpeaking(t);
  const repeat = t.fireTimers();
  await tick();
  await t.hear('stop');
  assert.equal(voice.stops(), 0);
  await voice.finish();
  await repeat;
});

test('A button cannot talk over the warning', async () => {
  const { t, voice, first } = await during([]);
  const before = t.said.length;
  await t.assistant.say('settings.sample');
  assert.equal(t.said.length, before);
  await voice.finish();
  await first;
});

test('Stop cuts in again once the warning is over', async () => {
  const t = setup({ readings: [expired()] });
  await t.hear('when does this expire');
  let stops = 0;
  t.ports.stopSpeaking = () => { stops += 1; };
  await t.hear('stop');
  assert.equal(stops, 1);
});

test('The warning follows its vibration even when a command is said during it', async () => {
  const t = setup({ readings: [expired()], haptics: true });
  const sleep = t.ports.sleep;
  let spoke = false;
  t.ports.sleep = async (ms) => {
    await sleep(ms);
    if (!spoke && t.cues.length) { spoke = true; await t.hear('start over'); }
  };
  await t.hear('when does this expire');
  assert.equal(count(t, /Warning: this has expired/), 1, t.text());
});
