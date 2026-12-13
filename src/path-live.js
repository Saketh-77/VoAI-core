// A running path check (obstacle-alerts): carries out what obstacles.js decides. Loaded by path-session.js on the
// first look, so a host that cannot check the path never loads it. Path speech goes to ports.say directly, so the
// conversation the model sees, the notices and the turn queue are as they were.
import { play, stop } from './haptics.js';
import { createPathWatch } from './obstacles.js';
import { loadReplyText, render } from './templates.js';
import { detectLanguage, replyLanguage } from './language.js';
import './path-names.js';

const HINT_GAP_MS = 20000; // the hint is not repeated at every stray word
const CUE_STOPS_AFTER_MS = 2000; // no frame for this long: the hazard is stale, the repeating cue stops (D13)

export function createPathLive(hub, text) {
  const { ports, state } = hub;
  const watch = createPathWatch();
  let why = null; // 'look' or 'walk' while the path screen is open
  let cue = null; // { name, everyMs, cancel }
  let lastFrameAt = -Infinity;
  let lines = 0; // routine path sentences being spoken
  let stops = 0; // stop alerts being spoken: nothing cuts one (path-hazards D1)
  let held = null; // a stop alert waiting for the answer being spoken

  const onPath = () => state.view.screen === 'path';
  const showPath = (patch) => onPath() && hub.update({ path: { ...state.view.path, ...patch } });

  function stopCue() {
    cue?.cancel?.();
    cue = null;
  }
  // The motor never runs under the voice: a tick that falls during speech is skipped (existing haptics rule).
  function tick() {
    if (!cue) return;
    if (ports.now() - lastFrameAt > CUE_STOPS_AFTER_MS || !onPath()) return stopCue();
    if (!lines && !stops && !hub.busyNow()) play(ports, cue.name);
    cue.cancel = ports.timer(cue.everyMs, tick);
  }
  function startCue(name, everyMs) {
    if (cue?.name === name) return; // same tier: the rhythm carries on
    stopCue();
    if (!everyMs) {
      if (!lines && !stops && !hub.busyNow()) play(ports, name);
      return;
    }
    cue = { name, everyMs, cancel: null };
    tick();
  }

  async function sayPath(id, vars, { urgent = false } = {}) {
    const line = text(id, vars);
    showPath({ said: line });
    if (urgent) stops += 1;
    else lines += 1;
    try {
      if (urgent) {
        stopCue();
        ports.stopSpeaking(); // only a routine path sentence can be playing here
        await play(ports, 'path_danger');
      }
      return await ports.say(line, state.lang);
    } finally {
      if (urgent) stops -= 1;
      else lines -= 1;
    }
  }

  async function carryOut(actions) {
    for (const action of actions) {
      if (action.view) {
        const { nearest } = action.view;
        if (!nearest) held = null; // gone while the answer was spoken: not worth a stop any more
        showPath(nearest ? { ...action.view, nearest: { ...nearest, name: text(`pathname.${nearest.name}`) } } : action.view);
      } else if ('cue' in action) {
        if (action.cue === null) stopCue();
        else startCue(action.cue, action.everyMs);
      } else if (action.say) {
        if (action.urgent && hub.busyNow()) held = action; // said as soon as the answer ends, before queued questions
        else if (action.urgent) await sayPath(action.say, action.vars, { urgent: true });
        else if (!lines && !stops && !hub.busyNow()) sayPath(action.say, action.vars); // never over another sentence
      }
    }
  }

  // Close the path screen's camera. Called on every screen change away from 'path'.
  function leaving() {
    if (!why) return;
    why = null;
    held = null;
    stopCue();
    stop(ports);
    watch.reset();
    Promise.resolve().then(() => ports.watchPath?.('walk_off')).catch(() => {});
  }

  // Open the path camera for a look or walking mode, on the path screen.
  async function start(mode, turn) {
    const sayNow = (id) => hub.sayText(text(id));
    if (!onPath()) hub.show({ screen: 'path', path: { state: 'watching', nearest: null, said: null } });
    why = mode === 'walk_on' ? 'walk' : 'look';
    watch.reset();
    let ok = false;
    try {
      ok = await ports.watchPath(mode);
    } catch {
      ok = false;
    }
    if (hub.stale(turn) || !onPath()) return undefined;
    if (!ok) {
      showPath({ state: 'resting' });
      return sayNow('path.unavailable');
    }
    if (mode === 'walk_on') return sayNow('path.walk_on');
    return undefined;
  }

  // From the phone, per processed frame. Ignored off the path screen.
  function frame(input = {}) {
    if (!onPath() || !why) return Promise.resolve();
    lastFrameAt = ports.now();
    const t = Number.isFinite(input.t) ? input.t : lastFrameAt;
    const busy = stops ? 'stop' : lines || hub.busyNow() ? 'line' : null;
    return carryOut(watch.frame({ ...input, t, why: input.why ?? why, busy }));
  }

  // From the phone when a check ends or cannot start.
  function end(input = {}) {
    if (!onPath() || !why) return Promise.resolve();
    return carryOut(watch.end({ why: input.why ?? why, reason: input.reason ?? 'done' }));
  }

  // The answer has been said: a stop alert held for it goes first.
  async function flushHeld() {
    const action = held;
    held = null;
    if (action && onPath()) await sayPath(action.say, action.vars, { urgent: true });
  }

  // Something said on the path screen that is not for it. Its language's path sentences are loaded first, so a
  // request made in a language not used yet is still understood.
  let hintAt = -Infinity;
  async function aside({ text: said, sttLang, probability }, again) {
    const { lang } = detectLanguage(said, sttLang, probability);
    if (lang) await loadReplyText(replyLanguage(lang));
    if (!onPath()) return undefined;
    if (hub.pathMode(said)) return again();
    if (said.split(/\s+/).length < 2 || lines || stops || ports.now() - hintAt < HINT_GAP_MS) return undefined;
    hintAt = ports.now();
    const to = lang ? replyLanguage(lang) : state.lang;
    lines += 1;
    try {
      return await ports.say(render({ id: 'path.hint' }, to), to);
    } finally {
      lines -= 1;
    }
  }

  return { aside, start, frame, end, leaving, flushHeld, held: () => Boolean(held) };
}
