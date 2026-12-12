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
