// What the stress test of 2026-12-12 found (stop-phrases, emergency-words).
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCommand, route } from '../src/intent.js';
import { isEcho } from '../src/echo.js';
import { setup, reading } from '../src/testing.js';

test('Said politely', () => {
  for (const said of ['please stop', 'Stop please.', 'ok stop', 'okay, stop', 'stop talking', 'be quiet', 'quiet']) {
    assert.equal(parseCommand(said), 'stop', said);
  }
  assert.equal(parseCommand('when should I stop taking it'), null);
});

test('Said plainly', () => {
  const emergencies = [
    'Grandpa is not breathing', "she isn't breathing", 'he stopped breathing', "I can't breath", 'call an ambulance', 'papa collapsed',
    'my throat is closing up', 'he is choking', 'she is having a seizure', 'I think he is having a heart attack',
    'सीने में दर्द', 'दम घुट रहा है', 'seene mein dard hai', 'గుండె నొప్పి', 'ಎದೆ ನೋವು',
  ];
  for (const said of emergencies) assert.equal(route(said).aspect, 'emergency', said);
});

test('Ordinary questions stay ordinary', () => {
  for (const said of ['when does this expire', 'is this for the heart', 'how many are left', 'is this safe for a sore throat']) {
    assert.notEqual(route(said).aspect, 'emergency', said);
  }
});

test('Stop while it says stop', () => {
  const reading = 'Stop use if rash occurs.';
  for (const said of ['stop', 'please stop', 'wait']) assert.equal(isEcho(said, `${reading} please wait`), false, said);
  assert.equal(isEcho('stop use if rash occurs', reading), true, 'the app hearing its own sentence');
});

const DOSED = () => reading({ dosage: 'Dosage: 1' });
const HELP = /108/;

test('Yes with an emergency', async () => {
  for (const said of ['yes chest pain', 'yes I fainted']) {
    for (const first of ['What is the dosage?', 'when does this expire']) { // a risk question open, then an offer open
      const t = setup({ readings: [DOSED()] });
      await t.hear(first);
      await t.hear(said);
      assert.deepEqual(t.dialled, ['108'], `${said} after ${first}`);
    }
  }
  const t = setup({ readings: [DOSED()] });
  await t.hear('What is the dosage?');
  t.clear();
  await t.hear('haan chakkar');
  assert.match(t.text(), /doctor/i);
});

test('Wording that arrives late', async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const tick = async () => { for (let i = 0; i < 5; i += 1) await new Promise(setImmediate); };
  const agent = { decide: async () => ({ action: { name: 'read_medicine', args: { topic: 'expiry', medicine: 'Crocin 500' } } }), word: async () => { await gate; return null; } };
  const t = setup({ agent });
  const first = t.hear('when does crocin expire');
  await tick();
  await t.hear('I cannot breathe');
  release();
  await first;
  await tick();
  assert.match(t.said.at(-1).text, HELP, 'nothing is said after the emergency');
  assert.equal(t.view().dial, '108', 'and its screen stays');
});

test('A dialer that fails', async () => {
  const t = setup();
  t.ports.dial = () => { throw new Error('no phone'); };
  await t.hear('I cannot breathe');
  assert.match(t.text(), HELP);
});
