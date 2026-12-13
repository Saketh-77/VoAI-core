// What is felt and said about hazards on the walking path (obstacle-alerts). Pure: each frame the phone reports,
// and the time, go in; actions come out: { say, vars, urgent }, { cue, everyMs }, { cue: null } (stop repeating),
// and { view }. The assistant carries them out (path-session.js).

const RANK = { danger: 0, near: 1, mid: 2, horizon: 3 };
const SAY_GAP_MS = { horizon: 8000, mid: 5000, near: 3000 };
const CUE = { mid: ['path_mid', 1500], near: ['path_near', 500] };
const MAX_METRES = 20;
const FARTHER_AFTER_MS = 1000; // a farther tier must hold this long, so a boundary does not flip back and forth
const CLEARED_AFTER_MS = 1000;
const FORGET_TRACK_MS = 5000;
const CROWD = { more: 5, windowMs: 15000, holdMs: 5000, repeatMs: 30000 };
const STOP_AGAIN = { closerBy: 0.5, afterMs: 2000 };
const SAME_WORDS_MS = 4000; // a hazard lost and found again is not a new warning
const REASONS = new Set(['hot', 'battery', 'no_model', 'camera_busy', 'offline', 'cloud_off', 'key_not_set', 'down', 'slow_network', 'rate_limited']);

// Detector (COCO) and Cloud Vision (Open Images) names, in lower case, to the names the core can say.
const NAMES = {
  person: 'person', man: 'person', woman: 'person', boy: 'person', girl: 'person', child: 'person',
  chair: 'chair', table: 'table', desk: 'table', 'coffee table': 'table', bench: 'bench', couch: 'couch', sofa: 'couch',
  door: 'door', stairs: 'stairs', box: 'box', bicycle: 'bicycle', motorcycle: 'motorcycle', car: 'car', van: 'car',
  taxi: 'car', bus: 'bus', truck: 'truck', dog: 'dog', cat: 'cat', cow: 'cow', cattle: 'cow', tree: 'tree',
  'street light': 'pole', 'traffic light': 'pole', 'parking meter': 'pole', 'fire hydrant': 'pole', pole: 'pole',
  'traffic sign': 'sign', 'stop sign': 'sign', 'waste container': 'bin', flowerpot: 'plant', houseplant: 'plant',
  'potted plant': 'plant', suitcase: 'suitcase', wheelchair: 'wheelchair', wall: 'wall', pothole: 'pothole',
  pot: 'pot', 'water pot': 'pot', vase: 'pot', bag: 'bag', backpack: 'bag', handbag: 'bag', cardboard: 'box',
};
const VEHICLES = new Set(['bicycle', 'motorcycle', 'car', 'bus', 'truck']);

export const nameKey = (label) => NAMES[String(label ?? '').trim().toLowerCase()] ?? 'something';
export const isVehicle = (label) => VEHICLES.has(nameKey(label));

export function tierOf({ metres, plane, kind, approaching }) {
  if (approaching) return 'danger';
  const high = plane === 'head' || plane === 'ground' || kind === 'drop' || kind === 'overhang';
  if (metres < (high ? 4 : 3)) return 'danger';
  if (metres < 10) return 'near';
  if (metres < 15) return 'mid';
  return 'horizon';
}

// One camera cannot measure far distances to the metre: "about" and a multiple of 5 from 10 metres; nearer, rounded down.
export const spokenMetres = (m) => (m >= 10 ? 5 * Math.round(m / 5) : Math.max(1, Math.floor(m)));

function stopLine(h) {
  if (h.approaching) return { say: 'path.stop_vehicle' };
  if (h.kind === 'drop') return { say: 'path.stop_drop' };
  if (h.kind === 'overhang' || h.plane === 'head') return { say: 'path.stop_head' };
  return { say: 'path.stop', vars: { name: nameKey(h.label) } };
}

function tierLine(tier, h) {
  const n = spokenMetres(h.metres);
  if (tier === 'horizon') return { say: 'path.horizon', vars: { n } };
  const name = nameKey(h.label);
  if (tier === 'mid') return { say: 'path.mid', vars: { name, n } };
  const id = h.free === 'left' ? 'path.near_left' : h.free === 'right' ? 'path.near_right' : 'path.near_blocked';
  return { say: id, vars: { name, n } };
}

const blankWindow = () => ({
  frames: [], tracks: new Map(), lastSay: {}, crowd: [], holdUntil: -Infinity, lastCrowded: -Infinity,
  told: new Set(), words: new Map(), had: false, alerted: false, lastHazardAt: -Infinity, clearTicked: true, why: 'look',
});

export function createPathWatch() {
  let w = blankWindow();

  const tell = (id, out, busy) => {
    if (busy || w.told.has(id)) return;
    w.told.add(id);
    out.push({ say: `path.${id}` });
  };

  // `busy` is what is being spoken: 'stop' lets nothing else be said, 'line' only a stop. What may not be said now
  // is not marked as said, so the first frame after the sentence decides (path-hazards D1).
  function frame({ t, why = 'look', hazards = [], limits = {}, source = 'device', busy = null }) {
    const out = [];
    w.why = why;
    if (limits.pose) tell('hold', out, busy);
    if (limits.pocket && why === 'look') tell('hold', out, busy);
    if (limits.dark) tell('dark', out, busy);
    if (limits.maxMetres) tell('slow', out, busy);
    const valid = (Array.isArray(hazards) ? hazards : []).filter((h) => h && Number.isFinite(h.metres) && h.metres > 0 && h.metres <= MAX_METRES);
    w.frames.push(new Set(valid.map((h) => h.track)));
    if (w.frames.length > 3) w.frames.shift();
    // A detector on the phone flickers: a hazard counts after two of three frames. A cloud check is one photo.
    const counted = source === 'cloud' ? valid : valid.filter((h) => w.frames.filter((f) => f.has(h.track)).length >= 2);
    for (const [id, track] of w.tracks) if (t - track.seen > FORGET_TRACK_MS) w.tracks.delete(id);

    for (const h of counted) {
      const raw = tierOf(h);
      let track = w.tracks.get(h.track);
      if (!track) {
        track = { tier: raw, far: null, stop: null, crowded: false, closer: true };
        w.tracks.set(h.track, track);
      } else if (RANK[raw] < RANK[track.tier]) Object.assign(track, { tier: raw, far: null, closer: true });
      else if (RANK[raw] > RANK[track.tier]) {
        if (track.far?.tier !== raw) track.far = { tier: raw, since: t };
        else if (t - track.far.since >= FARTHER_AFTER_MS) Object.assign(track, { tier: raw, far: null });
      } else track.far = null;
      if (track.tier !== 'danger') track.stop = null; // out of danger: coming back warns again
      Object.assign(track, { hazard: h, seen: t });
      if (!track.crowded && ['mid', 'near'].includes(track.tier)) {
        track.crowded = true;
        w.crowd.push(t);
      }
    }
    w.crowd = w.crowd.filter((at) => t - at <= CROWD.windowMs);

    if (!counted.length) {
      if (t - w.lastHazardAt >= CLEARED_AFTER_MS) {
        out.push({ cue: null });
        if (!w.clearTicked) {
          w.clearTicked = true;
          out.push({ cue: 'path_clear' }, { view: { state: limits.pose ? 'hold' : 'watching', nearest: null } });
        }
      }
      if (limits.pose && !out.some((a) => a.view)) out.push({ view: { state: 'hold' } });
      return out;
    }

    w.had = true;
    w.lastHazardAt = t;
    w.clearTicked = false;
    const [nearest] = counted.map((h) => ({ h, track: w.tracks.get(h.track) }))
      .sort((a, b) => RANK[a.track.tier] - RANK[b.track.tier] || a.h.metres - b.h.metres);
    const { h, track } = nearest;
    const tier = track.tier;
    out.push({ view: { state: 'watching', nearest: { name: nameKey(h.label), metres: spokenMetres(h.metres), tier, side: h.side ?? 'centre' } } });

    if (tier === 'danger') {
      const again = track.stop && h.metres <= track.stop.metres - STOP_AGAIN.closerBy && t - track.stop.t >= STOP_AGAIN.afterMs;
      if (busy !== 'stop' && (!track.stop || again)) {
        track.stop = { t, metres: h.metres };
        const line = stopLine(h);
        const key = `${line.say} ${line.vars?.name}`;
        const said = w.words.get(key);
        if (!said || t - said.t >= SAME_WORDS_MS || h.metres <= said.metres - STOP_AGAIN.closerBy) {
          w.words.set(key, { t, metres: h.metres });
          out.push({ ...line, urgent: true });
        }
      }
      out.push({ cue: null });
    } else if (!busy && w.crowd.length > CROWD.more && t - w.lastCrowded >= CROWD.repeatMs && tier !== 'horizon') {
      w.lastCrowded = t;
      w.holdUntil = t + CROWD.holdMs;
      out.push({ say: 'path.crowded' }, { cue: null });
    } else if (t < w.holdUntil && tier !== 'horizon') {
      out.push({ cue: null });
    } else {
      // The sentence first, so the repeating cue starts after it rather than under it.
      if (!busy && (track.closer || t - (w.lastSay[tier] ?? -Infinity) >= SAY_GAP_MS[tier])) {
        w.lastSay[tier] = t;
        out.push(tierLine(tier, h));
      }
      out.push(CUE[tier] ? { cue: CUE[tier][0], everyMs: CUE[tier][1] } : { cue: null });
    }
    w.alerted = true;
    if (!busy) for (const tr of w.tracks.values()) tr.closer = false;
    return out;
  }

  // The window has ended: say how, once. Then the next window starts afresh.
  function end({ why = w.why, reason = 'done' } = {}) {
    const out = [{ cue: null }];
    if (reason === 'done' && !w.had) {
      out.push({ cue: 'path_clear' });
      if (why === 'look') out.push({ say: 'path.nothing' });
    } else if (reason === 'pose' || (reason === 'pocket' && why === 'look')) tell('hold', out);
    else if (REASONS.has(reason)) tell(reason, out);
    else if (reason === 'off') tell('key_not_set', out);
    out.push({ view: { state: reason === 'hot' ? 'paused' : 'resting', nearest: null } });
    w = blankWindow();
    return out;
  }

  const reset = () => { w = blankWindow(); };
  return { frame, end, reset };
}
