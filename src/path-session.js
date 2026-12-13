// The path screen (obstacle-alerts): opening and closing it by voice. Part of the assistant (assistant.js): it
// shares the assistant's `hub`. What runs once the path camera is open is in path-live.js, loaded on first use, so a
// host that cannot check the path (the web app) never loads it.
import { render } from './templates.js';
import { pathRequest } from './path-phrases.js';

const CAMERA_IN_USE = ['reading', '2', '5', '5b', '5c'];

export function createPathSession(hub) {
  const { ports, state } = hub;
  let live = null; // path-live.js, once a look or walking mode has started

  const text = (id, vars = {}) => {
    const slots = { ...vars };
    if (slots.name) slots.name = render({ id: `pathname.${slots.name}` }, state.lang);
    return render({ id, slots }, state.lang);
  };
  const pathMode = (said) => pathRequest(said, state.view.screen);

  // Called by show() for every view that is not the path screen.
  function offPath(view) {
    delete view.path;
    if (state.view.screen === 'path') live?.leaving();
  }

  // A path phrase was heard (path-phrases.js): 'look', 'walk_on' or 'walk_off'.
  async function pathTurn(said, turn) {
    const mode = pathMode(said);
    hub.remember('user', said);
    const sayNow = (id) => hub.sayText(text(id));
    if (mode === 'walk_off') {
      hub.dropQueue();
      if (state.view.screen === 'path') hub.show({ screen: '1' }, { remember: false });
      return sayNow('path.walk_off');
    }
    if (!ports.watchPath) return sayNow('path.unavailable');
    if (state.task || (!state.view.final && CAMERA_IN_USE.includes(state.view.screen))) {
      await sayNow('path.camera_busy');
      if (state.task && !hub.stale(turn)) return hub.retry(state.task, turn); // the medicine task carries on, as after "okay"
      return undefined;
    }
    hub.dropQueue();
    live ??= (await import('./path-live.js')).createPathLive(hub, text);
    if (hub.stale(turn)) return undefined;
    return live.start(mode, turn);
  }

  return {
    pathMode, pathTurn, offPath,
    pathFrame: (input = {}) => (live ? live.frame(input) : Promise.resolve()),
    pathEnd: (input = {}) => (live ? live.end(input) : Promise.resolve()),
    flushHeld: () => live?.flushHeld(),
    pathAside: (utterance, again) => live?.aside(utterance, again),
    pathHeld: () => Boolean(live?.held()),
  };
}
