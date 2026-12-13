// haptic-cues: what the core asks to vibrate, and when.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { setup, reading, expired, noExpiry } from '../src/testing.js';
import { HAPTICS, patternOf, lengthOf } from '../src/haptics.js';

const motor = (over) => setup({ haptics: true, ...over });
const names = (t) => t.cues.map((c) => c.name);
const heard = (t, pattern) => t.said.find((s) => pattern.test(s.text));
const nothing = () => noExpiry({ name: null, ingredient: null, lines: [] });
const at = (x, y, w, h) => noExpiry({ name: null, lines: [{ text: 'tab', score: 0.9, box: { x, y, w, h } }] });
// The cue was asked for, and its sentence started only after the pattern and the silence.
const before = (t, name, pattern, silence = 120) => {
  const cue = t.cues.find((c) => c.name === name);
  const sentence = heard(t, pattern);
  assert.ok(cue && sentence, `${names(t)} / ${t.text()}`);
  assert.ok(sentence.at - cue.at >= lengthOf(name) + silence, `${name}: ${sentence.at - cue.at} ms`);
};

test('Listed patterns: each cue has the pattern in the design', () => {
  const shape = ({ pulses, everyMs, forMs }) => [pulses.map((p) => [p.ms, p.pauseMs]), everyMs, forMs];
  const listed = {
    listening_on: [[[17, 0], [18, 0]]], listening_off: [[[15, 0], [15, 0]]], tilted: [[[20, 60], [20, 0]], 350],
    centred: [[[20, 0]], 150, 1000], captured: [[[50, 60], [80, 0]]], working: [[[20, 0]], 600],
    move: [[[25, 0]], 600], distance: [[[25, 0]], 500], turn_over: [[[60, 80], [60, 0]]], several: [[[40, 80], [40, 0]]],
    caution: [[[100, 100], [100, 100], [100, 0]]], stuck: [[[300, 0]]], expired: [[[90, 70], [90, 70], [90, 70], [120, 0]]], count: [[[40, 250]]],
    path_clear: [[[25, 0]]], path_mid: [[[30, 0]], 1500], path_near: [[[30, 0]], 500], path_danger: [[[90, 70], [90, 70], [120, 0]]],
  };
  assert.deepEqual(Object.keys(HAPTICS).sort(), Object.keys(listed).sort());
  for (const [name, [pulses, everyMs, forMs]] of Object.entries(listed)) assert.deepEqual(shape(HAPTICS[name]), [pulses, everyMs, forMs], name);
  assert.ok(HAPTICS.expired.pulses.every((p) => p.strength === 1));
  assert.ok(HAPTICS.working.pulses[0].strength < HAPTICS.move.pulses[0].strength, 'soft');
});

test('Single file: the released script has the same vocabulary', () => {
  const context = vm.createContext({ console });
  vm.runInContext(readFileSync(new URL('../dist/voai-core.js', import.meta.url), 'utf8'), context);
  assert.equal(vm.runInContext('JSON.stringify(VoAICore.HAPTICS)', context), JSON.stringify(HAPTICS));
  assert.equal(vm.runInContext("VoAICore.patternOf('count', 3).pulses.length", context), 3);
});

test('Counting taps: one tap per pill from 1 to 10, none outside', () => {
  for (let n = 1; n <= 10; n += 1) assert.equal(patternOf('count', n).pulses.length, n);
  assert.equal(lengthOf('count', 3), 3 * 40 + 2 * 250);
  for (const n of [0, 11, 2.5, undefined]) assert.equal(patternOf('count', n), null);
});

test('Expired: the cue comes before the warning', async () => {
  const t = motor({ readings: [expired()] });
  await t.hear('When does this expire?');
  before(t, 'expired', /this has expired/, 450);
});

test('Expired: said again after silence, or after "continue", with its cue', async () => {
  const t = motor({ readings: [expired()] });
  await t.hear('When does this expire?');
  await t.fireTimers();
  assert.equal(names(t).filter((n) => n === 'expired').length, 2);
  await t.hear('later');
  await t.hear('continue');
  assert.equal(names(t).filter((n) => n === 'expired').length, 3);
});

test('Expiry missing: the caution cue before it is said, and no cue claims it while still asking to move', async () => {
  const t = motor({ readings: [noExpiry()] });
  await t.hear('When does this expire?');
  assert.deepEqual(names(t), ['distance', 'distance', 'distance', 'caution']);
  const caution = t.cues.at(-1);
  assert.ok(heard(t, /expiry date of Dolo 650 is not found/).at - caution.at >= lengthOf('caution') + 120);
});

test('Move instruction: turn over, sideways and distance each have their cue, camera fixes none', async () => {
  for (const [name, look] of [['move', at(0, 300, 200, 60)], ['distance', at(600, 340, 20, 20)], ['turn_over', at(450, 300, 350, 80)]]) {
    const t = motor({ readings: [look] });
    await t.hear('When does this expire?');
    before(t, name, name === 'move' ? /move the medicine/i : name === 'distance' ? /closer/i : /turn/i);
  }
  const t = motor({ readings: [{ reading: nothing(), quality: { sharpness: 300, contrast: 60, brightness: 10, motion: 2 } }] });
  await t.hear('When does this expire?');
  assert.deepEqual(names(t), ['stuck'], t.text());
});

test('Move instruction: asked to show one strip only', async () => {
  const t = motor({ counts: [{ count: null, strips: 2 }, { count: 4, strips: 1 }] });
  await t.hear('How many are left?');
  assert.deepEqual(names(t), ['several', 'count']);
});

test('Giving up: the stuck cue', async () => {
  const t = motor({ readings: [nothing()] });
  await t.hear('When does this expire?');
  before(t, 'stuck', new RegExp(t.said.at(-1).text.slice(0, 20)));
  assert.equal(names(t).at(-1), 'stuck');
});

test('Count: tapped after it is spoken, also for a medicine shown earlier', async () => {
  const t = motor({ readings: [reading(), reading({ name: 'Crocin 500' })], counts: [{ count: 6 }] });
  await t.hear('How many are left?');
  const tap = t.cues.find((c) => c.name === 'count');
  assert.equal(tap?.count, 6, t.text());
  assert.ok(tap.at - heard(t, /6 tablets/).at >= 150, 'after speech');
});

test('No reliable count: nothing is tapped', async () => {
  for (const result of [{ count: null, why: 'disagree' }, { count: null, approx: { pills: 4, unsure: 2 } }, { count: 12 }]) {
    const t = motor({ counts: [result] });
    await t.hear('How many are left?');
    assert.ok(!names(t).includes('count'), t.text());
  }
});

test('Interrupted during a cue: it is stopped and its sentence is not said', async () => {
  const t = motor({ readings: [noExpiry()] });
  const sleep = t.ports.sleep;
  let spoke = false;
  t.ports.sleep = async (ms) => {
    await sleep(ms);
    if (!spoke && t.cues.length) { spoke = true; await t.hear('start over'); }
  };
  await t.hear('When does this expire?');
  assert.ok(t.stops() >= 2, 'stopped when the user spoke');
  assert.ok(!heard(t, /closer/i), t.text());
  assert.deepEqual(names(t), ['distance']);
});

test('Interrupted during the sentence: the cue after it does not follow', async () => {
  const t = motor({ counts: [{ count: 6 }] });
  const say = t.ports.say;
  t.ports.say = async (text, ...rest) => {
    const result = await say(text, ...rest);
    if (/6 tablets/.test(text)) await t.hear('start over');
    return result;
  };
  await t.hear('How many are left?');
  assert.ok(!names(t).includes('count'), String(names(t)));
});

test('Emergency: help is said at once, with no cue before it', async () => {
  for (const words of ['I can not breathe please help', 'I feel dizzy']) {
    const t = motor({ readings: [expired()] });
    await t.hear('When does this expire?');
    t.cues.length = 0;
    t.clear();
    await t.hear(words);
    assert.match(t.said[0].text, /108|doctor/i, words);
    assert.ok(t.cues.every((c) => c.at > t.said[0].at), `${words}: ${JSON.stringify(t.cues)} ${t.text()}`);
  }
});

const conversation = async (t) => {
  await t.hear('When does this expire?');
  await t.hear('How many are left?');
  return [t.text(), t.views];
};
const strip = () => ({ readings: [expired()], counts: [{ count: 6 }] });

test('No vibration functions: the same words and screens, with no added wait', async () => {
  const plain = setup(strip());
  const sleeps = [];
  const sleep = plain.ports.sleep;
  plain.ports.sleep = (ms) => { sleeps.push(ms); return sleep(ms); };
  const [text, views] = await conversation(plain);
  assert.deepEqual(sleeps, []);
  assert.deepEqual([text, views], await conversation(motor(strip())));
});

test('Vibration fails: the answer is still spoken and shown', async () => {
  const expected = await conversation(setup(strip()));
  const fail = () => { throw new Error('no motor'); };
  for (const broken of [fail, async () => fail()]) {
    const t = motor(strip());
    t.ports.haptic = broken;
    t.ports.stopHaptics = broken;
    assert.deepEqual(await conversation(t), expected);
  }
});
