// Several questions in a row (voice-interaction). The test names are the spec's scenarios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GOOD_QUALITY, setup, reading, expired, noExpiry } from '../src/testing.js';
import { parseCommand } from '../src/intent.js';

const EXPIRY = 'When does it expire?';
const WHAT = 'What is this tablet?';
const AROUND = 'what is around me';
const OFFLINE = /describe surroundings offline/;
const FULL = /only three questions/;

// Keeps the first sentence matching `pattern` "being spoken" until finish(), or until the voice is stopped.
function hold(t, pattern) {
  const say = t.ports.say;
  let done = null;
  let begun;
  let stops = 0;
  const started = new Promise((resolve) => { begun = resolve; });
  t.ports.say = (text, ...rest) => {
    const result = say(text, ...rest);
    if (done || !pattern.test(text)) return result;
    return new Promise((resolve) => { done = resolve; begun(); });
  };
  t.ports.stopSpeaking = () => { stops += 1; done?.('cancelled'); };
  return { started, finish: () => done('end'), stops: () => stops };
}

// Starts a question and waits until the sentence matching `pattern` is being spoken.
async function during(pattern, question, options) {
  const t = setup(options);
  const voice = hold(t, pattern);
  const first = t.hear(question);
  await voice.started;
  return { t, voice, first, stops: voice.stops() };
}

const count = (t, pattern) => t.said.filter((s) => pattern.test(s.text)).length;

// ---------- Questions are answered in turn ----------
test('Asked while speaking', async () => {
  const { t, voice, first, stops } = await during(/This is Dolo/, WHAT);
  await t.hear(EXPIRY);
  assert.equal(t.said.length, 1, 'it waits');
  assert.equal(voice.stops(), stops, 'the voice goes on');
  voice.finish();
  await first;
  assert.match(t.said.at(-1).text, /expiry is on February 2027/);
});

test('Asked while working out', async () => {
  const t = setup();
  t.duringNextRead(() => t.hear(EXPIRY));
  await t.hear(WHAT);
  assert.match(t.said[0].text, /^This is Dolo 650/);
  assert.match(t.said[1].text, /expiry is on/);
});

test('More than three', async () => {
  const { t, voice, first } = await during(/expiry is on/, EXPIRY);
  for (let i = 0; i < 3; i += 1) await t.hear(EXPIRY);
  await t.hear('What is in it?');
  await t.hear('What is in it?');
  voice.finish();
  await first;
  for (let i = 0; i < 20 && t.said.length < 6; i += 1) await new Promise(setImmediate);
  assert.equal(count(t, /expiry is on/), 5, 'the first answer and the three expiry questions, and one more that mentions it');
  assert.equal(t.said.length, 6, 'the answer being spoken, then all five that waited');
  assert.equal(count(t, FULL), 0, 'no question is turned away');
});

test('No offer while waiting', async () => {
  const t = setup();
  t.duringNextRead(() => t.hear(AROUND));
  await t.hear(EXPIRY);
  assert.doesNotMatch(t.said[0].text, /Do you want to know/);
});

// ---------- Some words cut in at once ----------
async function cutIn(words) {
  const run = await during(/expiry is on/, EXPIRY);
  await run.t.hear(AROUND);
  await run.t.hear(words);
  await run.first;
  assert.ok(run.voice.stops() > run.stops, `${words}: the voice stops`);
  assert.equal(count(run.t, OFFLINE), 0, `${words}: the waiting question is dropped`);
  return run.t;
}

test('Emergency', async () => {
  const t = await cutIn('I can not breathe please help');
  assert.deepEqual(t.dialled, ['108']);
});

test('Stop', async () => {
  for (const words of ['stop', 'Wait.']) assert.equal((await cutIn(words)).said.length, 1, words);
});

test('Stop in Hindi', async () => {
  await cutIn('रुको');
});

test('Stop in every voiced language', () => {
  for (const words of ['stop', 'wait', 'रुको', 'ఆగు', 'ನಿಲ್ಲಿಸಿ', 'থামুন', 'રોકો', 'നിർത്തൂ', 'थांबा', 'ରୁହ', 'ਰੁਕੋ', 'நிறுத்து']) {
    assert.equal(parseCommand(words), 'stop', words);
  }
});

test('Stop while the label is being read goes back to the start', async () => {
  const t = setup({ readings: [noExpiry()] });
  t.duringNextRead(() => t.hear('stop'));
  await t.hear(WHAT);
  assert.equal(t.view().screen, '1');
});

test('Command', async () => {
  assert.equal((await cutIn('start over')).view().screen, '1');
});

test('Camera view', async () => {
  const { t, voice, first, stops } = await during(/expiry is on/, EXPIRY);
  await t.hear(AROUND);
  await t.hear('show camera');
  assert.equal(voice.stops(), stops);
  voice.finish();
  await first;
  assert.equal(count(t, OFFLINE), 1);
});

// ---------- A yes or okay never cuts an answer ----------
test('Okay during an answer', async () => {
  const { t, voice, first, stops } = await during(/This is Dolo/, WHAT);
  await t.hear('okay');
  await t.hear('');
  assert.equal(voice.stops(), stops);
  voice.finish();
  await first;
  assert.equal(t.said.length, 1);
});

test('Before the risk question is heard', async () => {
  const t = setup({ readings: [reading({ dosage: 'Dosage: 1' })] });
  t.keepLoading(/Do you understand the risk/);
  const first = t.hear('What is the dosage?');
  await new Promise((resolve) => setImmediate(resolve));
  await t.hear('yes');
  t.finishLoading();
  await first;
  assert.equal(t.view().risk, true, 'still waiting for its answer');
  assert.notEqual(t.view().screen, '1');
});

test('A yes heard before a newer risk question does not confirm it', async () => {
  const t = setup({ readings: [reading({ dosage: 'Dosage: 1' })] });
  await t.hear('What is the dosage?');
  const voice = hold(t, /Dosage|doctor/);
  const second = t.hear('What is the dosage?');
  await voice.started;
  await t.hear('yes');
  voice.finish();
  await second;
  assert.equal(t.view().risk, true);
  assert.notEqual(t.view().screen, '1');
});

test('While the risk question is heard', async () => {
  const { t, voice, first, stops } = await during(/Do you understand the risk/, 'What is the dosage?', { readings: [reading({ dosage: 'Dosage: 1' })] });
  await t.hear('yes');
  await first;
  assert.ok(voice.stops() > stops);
  assert.equal(t.view().screen, '1');
});

test('Yes to an offer', async () => {
  const { t, voice, first, stops } = await during(/Do you want to know what this medicine is/, EXPIRY);
  await t.hear('yes');
  assert.equal(voice.stops(), stops);
  assert.equal(t.said.length, 1);
  voice.finish();
  await first;
  assert.match(t.said.at(-1).text, /This is Dolo 650/);
});

test('A yes heard while a newer dosage answer is being worked out does not confirm it', async () => {
  const t = setup({ readings: [reading({ dosage: 'Dosage: 1' })] });
  await t.hear('What is the dosage?');
  t.duringNextRead(() => t.hear('yes'));
  await t.hear('What is the dosage?');
  assert.equal(t.view().risk, true);
  assert.notEqual(t.view().screen, '1');
});

// ---------- Speech during a request to move the strip ----------
test('Read again', async () => {
  const t = setup({ readings: [noExpiry()] });
  let reads = 0;
  t.duringNextWait(async () => { reads = t.captures(); await t.hear('okay'); });
  await t.hear(WHAT);
  assert.ok(reads > 0 && t.captures() > reads);
});

test('New question in the wait', async () => {
  const t = setup({ readings: [noExpiry()] });
  let saidThen = null;
  t.duringNextWait(async () => { await t.hear(AROUND); saidThen = t.text(); });
  await t.hear(WHAT);
  assert.match(saidThen, OFFLINE);
});

test('Already waiting', async () => {
  const t = setup({ readings: [noExpiry()] });
  t.duringNextRead(() => t.hear(AROUND));
  await t.hear(WHAT);
  assert.equal(count(t, OFFLINE), 1);
  assert.match(t.said.at(-1).text, OFFLINE, 'after the first question gave up');
  assert.ok(t.said.length > 3, t.text());
});

test('Already waiting: the question it replaced does not start the queue over the new one', async () => {
  const t = setup({ readings: [noExpiry()] });
  const voice = hold(t, OFFLINE);
  t.duringNextRead(() => t.hear(EXPIRY));
  t.duringNextWait(() => { t.hear(AROUND); }); // not awaited: its answer is still being spoken
  const first = t.hear(WHAT);
  await voice.started;
  const stops = voice.stops();
  await first;
  assert.equal(voice.stops(), stops, 'the new answer goes on');
  voice.finish();
});

// ---------- The core stops the voice ----------
test('Queued speech', async () => {
  const { t, voice, first, stops } = await during(/This is Dolo/, WHAT, { haptics: true });
  const motor = t.stops();
  await t.hear(EXPIRY);
  assert.equal(voice.stops(), stops);
  assert.equal(t.stops(), motor);
  voice.finish();
  await first;
});

test('Documented', () => {
  const doc = readFileSync(new URL('../docs/host-ports.md', import.meta.url), 'utf8');
  assert.match(doc, /Do not stop speech when the user starts to talk/);
  assert.match(doc, /`say` must always finish/);
});

test('An app that still stops', async () => {
  const { t, first } = await during(/This is Dolo/, WHAT);
  t.ports.stopSpeaking(); // the app's own stop
  await t.hear(EXPIRY);
  await first;
  assert.equal(count(t, /expiry is on/), 1);
});

// ---------- Cues keep clear of the voice and of help ----------
test('Queued question: the cue plays as it would have', async () => {
  const { t, voice, first } = await during(/6 tablets/, 'How many are left?', { counts: [{ count: 6 }], haptics: true });
  await t.hear(AROUND);
  voice.finish();
  await first;
  assert.ok(t.cues.some((c) => c.name === 'count'), 'the taps for six tablets');
  assert.equal(count(t, OFFLINE), 1);
});

// ---------- A queue for each person (speaker-queues) ----------
const COUNT = 'how many pills are left';
const ROOM = 'describe the room';
const A = { speaker: 'A' };
const B = { speaker: 'B' };
// Scene answers name the question, so the order of answers can be read back.
const cloudy = { counts: [{ count: 6 }], cloud: ({ text }) => ({ text: `About: ${text}.` }), cloudState: { enabled: true, keyConfigured: true, online: true } };
const answered = (t) => t.said.slice(1).map((s) => (s.text.match(/About: ([^.]+)/)?.[1] ?? (/expiry is on/.test(s.text) ? 'expiry' : /6 tablets/.test(s.text) ? 'count' : null))).filter(Boolean);

// A asks `first`; the queued questions arrive while its answer is being spoken.
async function session(first, queued, options = cloudy) {
  const t = setup(options);
  const voice = hold(t, /This is Dolo/);
  const run = t.hear(first, A);
  await voice.started;
  for (const [words, from] of queued) await t.hear(words, from);
  voice.finish();
  await run;
  return t;
}

test('A queue for each person', async () => {
  const t = await session(WHAT, [[EXPIRY, A], [EXPIRY, A], [EXPIRY, A], [ROOM, B]]);
  assert.equal(count(t, FULL), 0);
  assert.equal(count(t, /About: describe the room/), 1);
});

test('Jumps ahead of the same person\'s question', async () => {
  const t = await session(WHAT, [[AROUND, A], [EXPIRY, A]]);
  assert.deepEqual(answered(t), ['expiry', AROUND]);
});

test('Across people', async () => {
  const t = await session(WHAT, [[AROUND, A], [EXPIRY, A], [COUNT, B]]);
  assert.deepEqual(answered(t), ['expiry', 'count', AROUND]);
});

test('Back to the current queue', async () => {
  const t = await session(WHAT, [[AROUND, B], [ROOM, A], [COUNT, B]]);
  assert.deepEqual(answered(t), ['count', ROOM, AROUND]);
});

const dose = { readings: [reading({ dosage: 'Dosage: 1' })], ...cloudy };

test('Another voice says yes', async () => {
  const t = setup(dose);
  await t.hear('What is the dosage?', A);
  await t.hear('yes', B);
  assert.equal(t.view().risk, true);
});

test('Another voice says yes after its own question', async () => {
  const t = setup(dose);
  await t.hear('What is the dosage?', A);
  await t.hear(AROUND, B);
  await t.hear('yes', B);
  assert.notEqual(t.view().screen, '1');
  await t.hear('yes', A);
  assert.equal(t.view().screen, '1');
});

test('Another voice says yes after its queued question was answered', async () => {
  const t = setup(dose);
  t.duringNextRead(() => t.hear(AROUND, B)); // heard before A's risk question exists
  await t.hear('What is the dosage?', A);
  await t.hear('yes', B);
  assert.notEqual(t.view().screen, '1');
});

test('The person asked says yes', async () => {
  const t = setup(dose);
  await t.hear('What is the dosage?', A);
  await t.hear('yes', A);
  assert.equal(t.view().screen, '1');
});

test('Voice not known', async () => {
  const t = setup(dose);
  await t.hear('What is the dosage?', A);
  await t.hear('yes');
  assert.equal(t.view().screen, '1');
});

test('No tags', async () => {
  const t = await session(WHAT, [[EXPIRY, {}], [EXPIRY, {}], [EXPIRY, {}], [ROOM, {}]]);
  assert.equal(count(t, FULL), 0);
  assert.equal(count(t, /About:/), 1, 'one queue, and the fourth is answered too');
});

test('Untagged among tagged', async () => {
  const t = await session(WHAT, [[EXPIRY, A], [EXPIRY, A], [EXPIRY, A], [ROOM, {}]]);
  assert.equal(count(t, FULL), 0);
  assert.equal(count(t, /About:/), 1, 'it joined the queue of the person being served, and is answered');
});

test('Tag documented', () => {
  assert.match(readFileSync(new URL('../docs/host-ports.md', import.meta.url), 'utf8'), /`speaker`/);
});

test('Full of other talk', async () => {
  const t = await session(WHAT, [[AROUND, {}], [ROOM, {}], [AROUND, {}], [EXPIRY, {}]]);
  assert.equal(count(t, FULL), 0);
  assert.deepEqual(answered(t), ['expiry', AROUND, ROOM, AROUND], 'the medicine first, then all the others');
});

test("Another voice's longer sentence", async () => {
  const chatter = 'haan bhai mujhe sab samajh aa gaya match ka';
  const agent = { decide: async ({ text }) => (text === chatter ? { action: { name: 'answer_question', args: { answer: 'yes' } } } : null) };
  const t = setup({ ...dose, agent });
  await t.hear('What is the dosage?', A);
  await t.hear(chatter, B);
  assert.equal(t.said.filter((s) => /^Okay\b/.test(s.text)).length, 0, 'not confirmed');
  await t.hear('What is the dosage?', A);
  await t.hear(chatter, A);
  assert.equal(t.view().screen, '1', 'the person asked may say it at length');
});

test('Okay while the count waits', async () => {
  const t = setup({ counts: [{ count: null, why: 'blur' }, { count: 6 }] });
  t.duringNextWait(() => t.hear('okay'));
  await t.hear(COUNT, A);
  assert.equal(count(t, /6 tablets/), 1);
});

test("Another's okay while the medicine moves", async () => {
  const t = setup();
  let moved = false; // unreadable until the medicine has been moved
  t.ports.capture = async () => (t.advance(2000), { reading: reading(moved ? { dosage: 'Dosage: 1' } : { name: null, expiry: null }), quality: GOOD_QUALITY });
  t.duringNextWait(async () => { moved = true; await t.hear('okay', B); });
  await t.hear('What is the dosage?', A);
  assert.equal(t.view().risk, true, 'read after the okay');
  await t.hear('yes', B);
  assert.equal(t.view().risk, true, 'B was not asked');
  await t.hear('yes', A);
  assert.equal(t.view().screen, '1');
});
