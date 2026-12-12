// What the stress test of 2026-12-12 found (stop-phrases, emergency-words).
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCommand, route } from '../src/intent.js';
import { isEcho } from '../src/echo.js';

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
