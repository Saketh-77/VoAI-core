// The path screen and obstacle alerts (obstacle-alerts). The test names are the spec's scenarios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { setup, noExpiry } from '../src/testing.js';
import { createPathWatch, tierOf, spokenMetres, nameKey } from '../src/obstacles.js';
import { pathRequest, pathPhrases } from '../src/path-phrases.js';
import { route, parseCommand } from '../src/intent.js';
import { HAPTICS, lengthOf } from '../src/haptics.js';
import { checkView } from '../src/contract.js';
import { TEMPLATES, loadReplyText } from '../src/templates.js';
import '../src/path-names.js';

const { en } = TEMPLATES;

const tick = () => new Promise((resolve) => setImmediate(resolve));
const chair = (metres, extra = {}) => ({ track: 1, label: 'Chair', kind: 'object', metres, plane: 'body', side: 'centre', free: 'right', approaching: false, ...extra });

// A host whose phone can check the path.
function pathHost(options = {}) {
  const host = setup({ haptics: true, ...options });
  const asked = [];
  host.ports.watchPath = async (mode) => { asked.push(mode); return options.watch ?? true; };
  return { ...host, asked, names: () => host.cues.map((c) => c.name) };
}
const cloudFrame = (host, hazards, extra = {}) => host.assistant.pathFrame({ t: host.ports.now(), hazards, source: 'cloud', ...extra });

// ---------- Path requests ----------

test("What's ahead: the path screen is shown and a look is asked for, without the model", async () => {
  for (const phrase of ["What's ahead?", 'Anything in my way?', 'आगे क्या है', 'దారి చూడు']) {
    const decide = [];
    const host = pathHost({ agent: { decide: async (r) => { decide.push(r); return null; } } });
    await host.hear(phrase);
    assert.equal(host.view().screen, 'path', phrase);
    assert.deepEqual(host.asked, ['look'], phrase);
    assert.equal(decide.length, 0, phrase);
    assert.deepEqual(checkView(host.view()), [], phrase);
  }
});

test('Walking mode: on shows the path screen, off leaves it, each said', async () => {
  const host = pathHost();
  await host.hear('Start walking mode');
  assert.equal(host.view().screen, 'path');
  assert.match(host.text(), /Walking mode is on/);
  await host.hear('Stop walking mode');
  assert.equal(host.view().screen, '1');
  assert.deepEqual(host.asked, ['walk_on', 'walk_off']);
  assert.match(host.text(), /Walking mode is off/);
});

test('Emergencies first: an emergency on the path screen is handled as today', async () => {
  const host = pathHost();
  await host.hear('walking mode');
  await host.hear('I have chest pain');
  assert.notEqual(host.view().screen, 'path');
  assert.ok(host.asked.includes('walk_off'));
  assert.equal(pathRequest('I have chest pain', 'path'), null);
});

test('Phone cannot check: no watchPath, or false, says so and the screen does not change', async () => {
  const bare = setup();
  await bare.hear("what's ahead");
  assert.match(bare.text(), /can't check the path/);
  assert.equal(bare.views.some((v) => v.screen === 'path'), false);
  const refused = pathHost({ watch: false });
  await refused.hear("what's ahead");
  assert.match(refused.text(), /can't check the path/);
});

test('Existing phrases unchanged: no phrase in the existing tests is a path phrase', async () => {
  for (const lang of ['hi', 'te', 'kn', 'bn', 'gu', 'ml', 'mr', 'od', 'pa', 'ta']) await loadReplyText(lang);
  const dir = new URL('./', import.meta.url);
  const phrases = readdirSync(dir).filter((f) => f.endsWith('.test.js') && f !== 'path.test.js')
    .flatMap((f) => [...readFileSync(new URL(f, dir), 'utf8').matchAll(/(?:hear\(|text: )(['"`])((?:(?!\1).)+)\1/g)].map((m) => m[2]));
  assert.ok(phrases.length > 100, `${phrases.length}`);
  for (const p of phrases) assert.equal(pathRequest(p, '1'), null, p);
  // And no path phrase is something the existing rules understood.
  // Phrases matched only on the path screen may be ones the rules know ("what's in front of me"): they change nothing elsewhere.
  const all = Object.values(TEMPLATES).flatMap((t) => pathPhrases(t).filter((p) => pathRequest(p, '1')));
  assert.ok(all.length > 80, `${all.length}`);
  for (const p of all) {
    assert.equal(parseCommand(p), null, p);
    assert.equal(route(p).name, 'unknown', p);
  }
});

test("Room questions unchanged: what's around me is still a room description", async () => {
  for (const q of ["What's around me?", "What's in front of me?"]) {
    assert.equal(pathRequest(q, '1'), null, q);
    const host = pathHost();
    await host.hear(q);
    assert.equal(host.asked.length, 0, q);
  }
});

test('Model unchanged: the agent module has no path tool', () => {
  assert.doesNotMatch(readFileSync(new URL('../src/agent.js', import.meta.url), 'utf8'), /path|walking/i);
});

// ---------- Path screen ----------

test('By voice: open, look, check again, stop, with no button', async () => {
  const host = pathHost();
  await host.hear('Open walking mode');
  await host.hear("What's ahead?");
  await host.hear('Check again');
  assert.deepEqual(host.asked, ['walk_on', 'look', 'look']);
  await host.hear('Stop walking mode');
  assert.equal(host.view().screen, '1');
  assert.equal(host.asked.at(-1), 'walk_off');
});

test('Global commands: open settings, start over and back leave the path screen and close its camera', async () => {
  for (const [said, screen] of [['open settings', '6'], ['start over', '1'], ['back', '1'], ['stop', '1']]) {
    const host = pathHost();
    await host.hear('walking mode');
    await host.hear(said);
    assert.equal(host.view().screen, screen, said);
    assert.equal(host.asked.at(-1), 'walk_off', said);
    assert.equal('path' in host.view(), false, said);
  }
});

test('What it shows: the watch state, the nearest hazard and the last sentence', async () => {
  const host = pathHost();
  await host.hear("what's ahead");
  assert.deepEqual(host.view().path, { state: 'watching', nearest: null, said: null });
  await cloudFrame(host, [chair(6.4)]);
  assert.deepEqual(host.view().path.nearest, { name: 'Chair', metres: 6, tier: 'near', side: 'centre' });
  assert.equal(host.view().path.said, 'Chair 6 metres, step right.');
  assert.deepEqual(checkView(host.view()), []);
});

test('Medicine question: on the path screen nothing else reaches the medicine flow or the model', async () => {
  const decide = [];
  const host = pathHost({ agent: { decide: async (r) => { decide.push(r); return null; } } });
  await host.hear('walking mode');
  host.clear();
  await host.hear('when does this expire');
  assert.equal(host.view().screen, 'path');
  assert.match(host.text(), /You're in walking mode/);
  host.clear();
  await host.hear('what is this tablet');
  assert.equal(host.text(), ''); // the hint is not repeated at once
  assert.equal(decide.length, 0);
  assert.equal(host.captures(), 0);
  await host.hear('back');
  assert.equal(host.view().screen, '1');
});

test("In front of me: a look on the path screen, a room description elsewhere, in a language not used yet", async () => {
  const host = pathHost();
  await host.hear('walking mode');
  await host.hear("What's in front of me?");
  await host.hear('నా ముందు ఏముంది?', { sttLang: 'te-IN', probability: 1 });
  assert.deepEqual(host.asked, ['walk_on', 'look', 'look']);
  assert.equal(pathRequest("What's in front of me?", '1'), null);
});

test('Other screens unchanged: no path key off the path screen', async () => {
  const host = pathHost();
  await host.hear('when does this expire');
  for (const v of host.views) assert.equal('path' in v, false);
});

// ---------- Distance tiers ----------

test('Tier bounds: 20, 15, 14.9, 10, 9.9, 3, 2.9 metres', () => {
  assert.deepEqual([20, 15, 14.9, 10, 9.9, 3, 2.9].map((metres) => tierOf({ metres, plane: 'body' })),
    ['horizon', 'horizon', 'mid', 'mid', 'near', 'near', 'danger']);
});

test('Head and ground: 3.9 metres is danger', () => {
  assert.equal(tierOf({ metres: 3.9, plane: 'head' }), 'danger');
  assert.equal(tierOf({ metres: 3.9, plane: 'ground' }), 'danger');
  assert.equal(tierOf({ metres: 3.9, plane: 'body' }), 'near');
});

test('Beyond 20 metres: nothing', () => {
  const w = createPathWatch();
  const out = w.frame({ t: 0, hazards: [chair(20.5)], source: 'cloud' });
  assert.equal(out.some((a) => a.say || a.cue), false);
});

test('Flicker: a device hazard in one frame of three is not told', () => {
  const w = createPathWatch();
  const all = [
    ...w.frame({ t: 0, hazards: [chair(5)] }),
    ...w.frame({ t: 100, hazards: [] }),
    ...w.frame({ t: 200, hazards: [] }),
  ];
  assert.equal(all.some((a) => a.say || a.cue), false);
  const seen = [...w.frame({ t: 300, hazards: [chair(5)] }), ...w.frame({ t: 400, hazards: [chair(5)] })];
  assert.ok(seen.some((a) => a.say === 'path.near_right'));
});

test('Cloud check: one cloud chair at 4 metres counts at once, in near', () => {
  const out = createPathWatch().frame({ t: 0, hazards: [chair(4)], source: 'cloud' });
  assert.deepEqual(out.find((a) => a.say), { say: 'path.near_right', vars: { name: 'chair', n: 4 } });
});

test('Moving away: a farther tier after 1 second, a nearer one at once', () => {
  const w = createPathWatch();
  const tierAt = (t, metres) => w.frame({ t, hazards: [chair(metres)], source: 'cloud' }).find((a) => a.view)?.view.nearest.tier;
  assert.equal(tierAt(0, 6), 'near');
  assert.equal(tierAt(500, 11), 'near');
  assert.equal(tierAt(1600, 11), 'mid');
  assert.equal(tierAt(1700, 5), 'near');
});

// ---------- Tier alerts ----------

test('Horizon: said once in 7 seconds, nothing vibrates', () => {
  const w = createPathWatch();
  const out = [];
  for (let t = 0; t <= 7000; t += 1000) out.push(...w.frame({ t, hazards: [chair(18)], source: 'cloud' }));
  assert.deepEqual(out.filter((a) => a.say), [{ say: 'path.horizon', vars: { n: 20 } }]);
  assert.equal(out.some((a) => a.cue), false);
});

test('Mid: cue every 1.5 s, sentence no more than every 5 s', () => {
  const w = createPathWatch();
  const out = [];
  for (let t = 0; t < 5000; t += 1000) out.push(...w.frame({ t, hazards: [chair(13)], source: 'cloud' }));
  assert.equal(out.filter((a) => a.say).length, 1);
  assert.ok(out.some((a) => a.cue === 'path_mid' && a.everyMs === 1500));
  assert.equal(w.frame({ t: 5000, hazards: [chair(13)], source: 'cloud' }).filter((a) => a.say).length, 1);
});

test('Near with a free side: "Something 6 metres, step right." every 3 s at most, cue every 0.5 s', async () => {
  const host = pathHost();
  await host.hear("what's ahead");
  await cloudFrame(host, [chair(6.4, { label: 'Lamp post' })]);
  assert.match(host.text(), /Something 6 metres, step right\./);
  host.advance(500);
  await host.fireTimers(); // the first pulse waits for the sentence: the motor never runs under the voice
  assert.equal(host.cues.at(-1).name, 'path_near');
  host.clear();
  host.advance(1500);
  await cloudFrame(host, [chair(6.4, { label: 'Lamp post' })]);
  assert.equal(host.text(), '');
});

test('Near and blocked: the sentence says the path is blocked', () => {
  const out = createPathWatch().frame({ t: 0, hazards: [chair(5, { free: null })], source: 'cloud' });
  assert.equal(out.find((a) => a.say).say, 'path.near_blocked');
  assert.equal(en['path.near_blocked'], '{name} {n} metres, path blocked.');
});

test('Nearer tier: said at once', () => {
  const w = createPathWatch();
  w.frame({ t: 0, hazards: [chair(12)], source: 'cloud' });
  const out = w.frame({ t: 300, hazards: [chair(8)], source: 'cloud' });
  assert.equal(out.find((a) => a.say)?.say, 'path.near_right');
});

test('Distances: about and a multiple of 5 from 10 metres, rounded down under 10, at least 1', () => {
  assert.deepEqual([18, 12.4, 10, 9.9, 6.4, 1.2, 0.4].map(spokenMetres), [20, 10, 10, 9, 6, 1, 1]);
});

test('Not over an answer, and During an answer: a stop alert waits for the sentence, then goes first', async () => {
  const host = pathHost();
  host.keepLoading(/Walking mode is on/);
  const opening = host.hear('walking mode');
  await tick();
  await cloudFrame(host, [chair(8)]);
  assert.doesNotMatch(host.text(), /Chair 8/); // not over an answer
  await cloudFrame(host, [chair(2)]);
  assert.doesNotMatch(host.text(), /Stop!/);
  host.finishLoading();
  await opening;
  assert.match(host.text(), /Walking mode is on.*\| Stop! Chair\./);
});

test('Between cloud checks: the near cue repeats on the timer and stops 2 s after the last check', async () => {
  const host = pathHost();
  await host.hear("what's ahead");
  await cloudFrame(host, [chair(5)]);
  const count = () => host.names().filter((n) => n === 'path_near').length;
  const first = count();
  host.advance(500);
  await host.fireTimers();
  host.advance(500);
  await host.fireTimers();
  assert.equal(count(), first + 2);
  host.advance(1500);
  await host.fireTimers();
  assert.equal(count(), first + 2); // 2.5 s after the check: stopped
  await host.fireTimers();
  assert.equal(count(), first + 2);
});

test('Only on the path screen: frames elsewhere are ignored', async () => {
  const host = pathHost();
  await cloudFrame(host, [chair(2)]);
  await host.assistant.pathEnd({ reason: 'done' });
  assert.equal(host.text(), '');
  assert.equal(host.cues.length, 0);
});

// ---------- Danger stop ----------

test('Danger: the danger cue, then "Stop! Chair." 450 ms after it ends', async () => {
  const host = pathHost();
  await host.hear("what's ahead");
  const before = host.said.length;
  await cloudFrame(host, [chair(2)]);
  const cue = host.cues.find((c) => c.name === 'path_danger');
  const line = host.said.slice(before).find((s) => s.text === 'Stop! Chair.');
  assert.ok(cue && line);
  assert.equal(line.at - cue.at, lengthOf('path_danger') + 450);
});

test('Vehicle approaching, Head height and drop: what is known is said', () => {
  const said = (h) => createPathWatch().frame({ t: 0, hazards: [h], source: 'cloud' }).find((a) => a.urgent)?.say;
  assert.equal(said(chair(18, { label: 'car', approaching: true })), 'path.stop_vehicle');
  assert.equal(said(chair(3.5, { label: null, plane: 'head', kind: 'overhang' })), 'path.stop_head');
  assert.equal(said(chair(3.5, { label: null, plane: 'ground', kind: 'drop' })), 'path.stop_drop');
});

test('Standing still and Closer: no repeat unless 0.5 m closer after 2 s', () => {
  const w = createPathWatch();
  const stops = (t, metres) => w.frame({ t, hazards: [chair(metres)], source: 'cloud' }).filter((a) => a.urgent).length;
  assert.equal(stops(0, 2.5), 1);
  assert.equal(stops(1000, 2.5), 0);
  assert.equal(stops(1500, 1.9), 0); // closer, but under 2 s
  assert.equal(stops(3000, 2.4), 0); // 2 s, but not 0.5 m closer
  assert.equal(stops(3100, 1.9), 1);
});

// ---------- Crowded path ----------

test('Crowded, Danger still told, Not repeated', () => {
  const w = createPathWatch();
  let out = [];
  for (let i = 1; i <= 6; i += 1) out = w.frame({ t: i * 1000, hazards: [chair(12, { track: i })], source: 'cloud' });
  assert.ok(out.some((a) => a.say === 'path.crowded'));
  const held = w.frame({ t: 7000, hazards: [chair(8, { track: 7 })], source: 'cloud' });
  assert.equal(held.some((a) => a.say), false);
  const danger = w.frame({ t: 8000, hazards: [chair(2, { track: 8 })], source: 'cloud' });
  assert.ok(danger.some((a) => a.urgent));
  let again = [];
  for (let i = 0; i < 6; i += 1) again.push(...w.frame({ t: 26000 + i * 100, hazards: [chair(12, { track: 20 + i })], source: 'cloud' }));
  assert.equal(again.some((a) => a.say === 'path.crowded'), false);
  again = [];
  for (let i = 0; i < 6; i += 1) again.push(...w.frame({ t: 37000 + i * 100, hazards: [chair(12, { track: 40 + i })], source: 'cloud' }));
  assert.ok(again.some((a) => a.say === 'path.crowded'));
});

// ---------- Never says clear ----------

test('Look finds nothing: the clear cue and "I don\'t see anything ahead."', async () => {
  const host = pathHost();
  await host.hear("what's ahead");
  await host.assistant.pathEnd({ why: 'look', reason: 'done' });
  assert.ok(host.names().includes('path_clear'));
  assert.match(host.text(), /I don't see anything ahead\. Keep using your cane\./);
});

test('Walking finds nothing: only the clear cue', async () => {
  const host = pathHost();
  await host.hear('walking mode');
  host.clear();
  await host.assistant.pathEnd({ why: 'walk', reason: 'done' });
  assert.ok(host.names().includes('path_clear'));
  assert.equal(host.text(), '');
});

test('Cleared: one clear cue 1 s after the last hazard, nothing said', () => {
  const w = createPathWatch();
  w.frame({ t: 0, hazards: [chair(6)], source: 'cloud' });
  const soon = w.frame({ t: 500, hazards: [], source: 'cloud' });
  assert.equal(soon.some((a) => a.cue === 'path_clear'), false);
  const later = w.frame({ t: 1200, hazards: [], source: 'cloud' });
  assert.equal(later.filter((a) => a.cue === 'path_clear').length, 1);
  assert.equal(later.some((a) => a.say), false);
  assert.equal(w.frame({ t: 2400, hazards: [], source: 'cloud' }).some((a) => a.cue === 'path_clear'), false);
});

const LANGS = ['en', 'hi', 'te', 'kn', 'bn', 'gu', 'ml', 'mr', 'od', 'pa', 'ta'];
const table = async (lang) => (lang === 'en' ? en : (await import(`../src/reply-text/${lang}.js`)).default);
const PATH_KEYS = Object.keys(en).filter((k) => k.startsWith('path.') || k.startsWith('pathname.') || k.startsWith('pathphrase.'));

test('No clear words: no path sentence says clear or safe', async () => {
  assert.ok(PATH_KEYS.length >= 50);
  for (const lang of LANGS) {
    const t = await table(lang);
    for (const k of PATH_KEYS) assert.doesNotMatch(t[k], /\b(clear|safe)\b/i, `${lang} ${k}`);
  }
});

// ---------- Reasons ----------

test('Held wrong: said once for a look', () => {
  const w = createPathWatch();
  const a = w.frame({ t: 0, why: 'look', hazards: [], limits: { pose: true }, source: 'cloud' });
  const b = w.frame({ t: 500, why: 'look', hazards: [], limits: { pose: true }, source: 'cloud' });
  assert.equal([...a, ...b].filter((x) => x.say === 'path.hold').length, 1);
});

test('Pocket while walking: nothing said', () => {
  const w = createPathWatch();
  assert.equal(w.frame({ t: 0, why: 'walk', hazards: [], limits: { pocket: true } }).some((a) => a.say), false);
  assert.equal(w.end({ why: 'walk', reason: 'pocket' }).some((a) => a.say), false);
});

test('Each reason and Cloud reasons: the matching sentence once per look', () => {
  for (const reason of ['hot', 'battery', 'no_model', 'camera_busy', 'offline', 'cloud_off', 'key_not_set', 'down', 'slow_network', 'rate_limited']) {
    const w = createPathWatch();
    assert.deepEqual(w.end({ why: 'look', reason }).filter((a) => a.say), [{ say: `path.${reason}` }], reason);
  }
  const w = createPathWatch();
  const out = [...w.frame({ t: 0, hazards: [], limits: { dark: true, maxMetres: 10 } }), ...w.frame({ t: 100, hazards: [], limits: { dark: true, maxMetres: 10 } })];
  assert.deepEqual(out.filter((a) => a.say).map((a) => a.say), ['path.dark', 'path.slow']);
});

test('Camera in use: a path phrase while a medicine is being read says so, and the reading carries on', async () => {
  const host = pathHost({ readings: [noExpiry()] });
  const plain = setup({ readings: [noExpiry()] }); // the same wait, with "okay" said instead
  plain.duringNextWait(async () => { await plain.hear('okay'); });
  await plain.hear('What is this tablet?');
  host.duringNextWait(async () => { await host.hear("what's ahead"); });
  await host.hear('What is this tablet?');
  assert.match(host.text(), /The camera is reading a medicine/);
  assert.equal(host.asked.length, 0);
  assert.equal(host.text().replace(" | The camera is reading a medicine. Ask again when it's done.", ''), plain.text());
  assert.deepEqual(host.views.map((v) => v.screen), plain.views.map((v) => v.screen));
});

// ---------- Cue patterns ----------

test('Patterns: the four path cues', () => {
  const shape = (p) => p.pulses.map(({ ms, pauseMs, strength }) => [ms, pauseMs, strength]);
  assert.deepEqual(shape(HAPTICS.path_clear), [[25, 0, 0.47]]);
  assert.deepEqual(shape(HAPTICS.path_mid), [[30, 0, 0.51]]);
  assert.deepEqual(shape(HAPTICS.path_near), [[30, 0, 0.63]]);
  assert.deepEqual(shape(HAPTICS.path_danger), [[90, 70, 1], [90, 70, 1], [120, 0, 1]]);
});

test('Released script: the four cues are in the vocabulary', () => {
  const context = vm.createContext({ console });
  vm.runInContext(readFileSync(new URL('../dist/voai-core.js', import.meta.url), 'utf8'), context);
  for (const name of ['path_clear', 'path_mid', 'path_near', 'path_danger']) assert.ok(vm.runInContext(`'${name}' in VoAICore.HAPTICS`, context), name);
});

// ---------- Sentences ----------

test('All languages: every path sentence exists, with its distance in digits', async () => {
  for (const lang of LANGS) {
    const t = await table(lang);
    for (const k of PATH_KEYS) {
      assert.ok(t[k], `${lang} ${k}`);
      if (en[k].includes('{n}')) assert.ok(t[k].includes('{n}'), `${lang} ${k}`);
      if (en[k].includes('{name}')) assert.ok(t[k].includes('{name}'), `${lang} ${k}`);
    }
  }
});

test('Cloud names and Unknown name: known in any case, the rest are something', () => {
  assert.deepEqual(['Chair', 'Table', 'Person', 'Door', 'Stairs', 'WOMAN', 'Waste container', 'Lamp', '', null].map(nameKey),
    ['chair', 'table', 'person', 'door', 'stairs', 'person', 'bin', 'something', 'something', 'something']);
});

// ---------- A sentence is finished, and the new names (path-hazards) ----------

const said = (actions) => actions.filter((a) => a.say).map((a) => [a.say, a.vars?.name]);
const see = (w, t, hazards, busy) => said(w.frame({ t, hazards, source: 'cloud', busy }));

test('Routine line finished: what may not be said is not counted as said, and the next frame says it', () => {
  const w = createPathWatch();
  see(w, 0, [chair(8)]);
  assert.deepEqual(see(w, 100, [chair(5, { track: 2, label: 'box' })], 'line'), []);
  assert.deepEqual(see(w, 200, [chair(5, { track: 2, label: 'box' })]), [['path.near_right', 'box']]);
});

test('Stop finished and Stop over a routine line', () => {
  const w = createPathWatch();
  assert.deepEqual(see(w, 0, [chair(2, { label: 'wall' })], 'line'), [['path.stop', 'wall']]);
  assert.deepEqual(see(w, 100, [chair(2, { track: 2, label: 'stairs', plane: 'ground' })], 'stop'), []);
  assert.deepEqual(see(w, 900, [chair(2, { track: 2, label: 'stairs', plane: 'ground' })]), [['path.stop', 'stairs']]);
});

test('Stop finished, on the phone: a second hazard does not cut the stop being spoken', async () => {
  const host = pathHost();
  await host.hear("what's ahead");
  let cuts = 0;
  host.ports.stopSpeaking = () => { cuts += 1; };
  host.keepLoading(/Stop! Wall/);
  const first = cloudFrame(host, [chair(2, { label: 'wall' })]);
  for (let i = 0; i < 5; i += 1) await tick();
  const before = cuts;
  await cloudFrame(host, [chair(1.5, { track: 2, label: 'box' })]);
  assert.equal(cuts, before);
  assert.doesNotMatch(host.text(), /Stop! Box/);
  host.finishLoading();
  await first;
  await cloudFrame(host, [chair(1.5, { track: 2, label: 'box' })]);
  assert.match(host.text(), /Stop! Wall\. \| Stop! Box\./);
});

test('Hint finished: a routine hazard does not cut the walking-mode hint', async () => {
  const host = pathHost();
  await host.hear('walking mode');
  host.keepLoading(/You're in walking mode/);
  const hint = host.hear('when does this expire');
  for (let i = 0; i < 5; i += 1) await tick();
  await cloudFrame(host, [chair(8)]);
  assert.doesNotMatch(host.text(), /Chair 8/);
  host.finishLoading();
  await hint;
  await cloudFrame(host, [chair(8)]);
  assert.match(host.text(), /Chair 8 metres/);
});

test('Lost and found again: the same stop words are not repeated within 4 seconds', () => {
  const w = createPathWatch();
  const wall = (track, metres) => [chair(metres, { track, label: 'wall' })];
  assert.equal(see(w, 0, wall(1, 2)).length, 1);
  assert.equal(see(w, 1000, wall(2, 2)).length, 0);
  assert.equal(see(w, 2000, wall(3, 1.4)).length, 1); // nearer
  assert.equal(see(w, 6500, wall(4, 1.4)).length, 1); // long after
});

test('Named, Stairs and wall out loud, Every language', async () => {
  assert.deepEqual(['wall', 'pothole', 'water pot', 'backpack', 'cardboard', 'stairs'].map(nameKey), ['wall', 'pothole', 'pot', 'bag', 'box', 'stairs']);
  for (const [h, line] of [[chair(3.5, { label: 'stairs', plane: 'ground' }), 'Stop! Stairs.'], [chair(2, { label: 'wall' }), 'Stop! Wall.']]) {
    const host = pathHost();
    await host.hear("what's ahead");
    await cloudFrame(host, [h]);
    assert.ok(host.text().includes(line), host.text());
    assert.ok(host.names().includes('path_danger'));
  }
  for (const lang of LANGS) {
    const t = await table(lang);
    for (const name of ['wall', 'stairs', 'pothole', 'pot', 'bag', 'box']) assert.ok(t[`pathname.${name}`], `${lang} ${name}`);
  }
});
