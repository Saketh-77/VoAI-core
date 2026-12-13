// The path screen (obstacle-alerts): opening and closing it by voice, and carrying out what obstacles.js decides.
// Part of the assistant (assistant.js): it shares the assistant's `hub`. Path speech goes to ports.say directly, so
// the conversation the model sees, the notices and the turn queue are as they were.
import { render } from './templates.js';
import { play, stop } from './haptics.js';
import { createPathWatch } from './obstacles.js';
import { pathRequest } from './path-phrases.js';

const CUE_STOPS_AFTER_MS = 2000; // no frame for this long: the hazard is stale, the repeating cue stops (D13)
const CAMERA_IN_USE = ['reading', '2', '5', '5b', '5c'];

export function createPathSession(hub) {
  const { ports, state } = hub;
  const watch = createPathWatch();
  let why = null; // 'look' or 'walk' while the path screen is open
  let cue = null; // { name, everyMs, cancel }
  let lastFrameAt = -Infinity;
  let speaking = 0; // path sentences being spoken
  let held = null; // a stop alert waiting for the answer being spoken

  const onPath = () => state.view.screen === 'path';
  const text = (id, vars = {}) => {
    const slots = { ...vars };
    if (slots.name) slots.name = render({ id: `pathname.${slots.name}` }, state.lang);
    return render({ id, slots }, state.lang);
  };
  const showPath = (patch) => onPath() && hub.update({ path: { ...state.view.path, ...patch } });

  function stopCue() {
    cue?.cancel?.();
    cue = null;
  }
  // The motor never runs under the voice: a tick that falls during speech is skipped (existing haptics rule).
  function tick() {
    if (!cue) return;
    if (ports.now() - lastFrameAt > CUE_STOPS_AFTER_MS || !onPath()) return stopCue();
    if (!speaking && !hub.busyNow()) play(ports, cue.name);
    cue.cancel = ports.timer(cue.everyMs, tick);
  }
  function startCue(name, everyMs) {
    if (cue?.name === name) return; // same tier: the rhythm carries on
    stopCue();
    if (!everyMs) {
      if (!speaking && !hub.busyNow()) play(ports, name);
      return;
    }
    cue = { name, everyMs, cancel: null };
    tick();
  }

  async function sayPath(id, vars, { urgent = false } = {}) {
    const line = text(id, vars);
    showPath({ said: line });
    speaking += 1;
    try {
      if (urgent) {
        stopCue();
        ports.stopSpeaking(); // only an earlier path sentence can be playing here
        await play(ports, 'path_danger');
      }
      return await ports.say(line, state.lang);
    } finally {
      speaking -= 1;
    }
  }

  async function carryOut(actions) {
    for (const action of actions) {
      if (action.view) {
        const { nearest } = action.view;
        showPath(nearest ? { ...action.view, nearest: { ...nearest, name: text(`pathname.${nearest.name}`) } } : action.view);
      }
      else if ('cue' in action) {
        if (action.cue === null) stopCue();
        else startCue(action.cue, action.everyMs);
      } else if (action.say) {
        if (action.urgent && hub.busyNow()) held = action; // said as soon as the answer ends, before queued questions
        else if (action.urgent) await sayPath(action.say, action.vars, { urgent: true });
        else if (!speaking && !hub.busyNow()) sayPath(action.say, action.vars); // never over an answer or a stop alert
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

  const pathMode = (said) => pathRequest(said, state.view.screen);

  // Called by show() for every view that is not the path screen.
  function offPath(view) {
    delete view.path;
    if (state.view.screen === 'path') leaving();
  }

  // A path phrase was heard (path-phrases.js): 'look', 'walk_on' or 'walk_off'.
  async function pathTurn(said, turn) {
    const mode = pathMode(said);
    hub.remember('user', said);
    const sayNow = (id) => hub.sayText(text(id));
    if (mode === 'walk_off') {
      hub.dropQueue();
      if (onPath()) hub.show({ screen: '1' }, { remember: false });
      return sayNow('path.walk_off');
    }
    if (!ports.watchPath) return sayNow('path.unavailable');
    if (state.task || (!state.view.final && CAMERA_IN_USE.includes(state.view.screen))) {
      await sayNow('path.camera_busy');
      if (state.task && !hub.stale(turn)) return hub.retry(state.task, turn); // the medicine task carries on, as after "okay"
      return undefined;
    }
    hub.dropQueue();
    const wanted = mode === 'walk_on' ? 'walk' : 'look';
    if (!onPath()) hub.show({ screen: 'path', path: { state: 'watching', nearest: null, said: null } });
    why = wanted;
    watch.reset();
    let ok = false;
    try {
      ok = await ports.watchPath(mode);
    } catch {
      ok = false;
    }
    if (hub.stale(turn) || !onPath()) return;
    if (!ok) {
      showPath({ state: 'resting' });
      return sayNow('path.unavailable');
    }
    if (mode === 'walk_on') return sayNow('path.walk_on');
  }

  // From the phone, per processed frame. Ignored off the path screen.
  function pathFrame(input = {}) {
    if (!onPath() || !why) return Promise.resolve();
    lastFrameAt = ports.now();
    const t = Number.isFinite(input.t) ? input.t : lastFrameAt;
    return carryOut(watch.frame({ ...input, t, why: input.why ?? why }));
  }

  // From the phone when a check ends or cannot start.
  function pathEnd(input = {}) {
    if (!onPath() || !why) return Promise.resolve();
    return carryOut(watch.end({ why: input.why ?? why, reason: input.reason ?? 'done' }));
  }

  // The answer has been said: a stop alert held for it goes first.
  async function flushHeld() {
    const action = held;
    held = null;
    if (action && onPath()) await sayPath(action.say, action.vars, { urgent: true });
  }

  return { pathMode, pathTurn, pathFrame, pathEnd, offPath, flushHeld, pathHeld: () => Boolean(held) };
}
