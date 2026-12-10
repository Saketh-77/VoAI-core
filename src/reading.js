// How camera frames are combined into one reading: which reader is used, when two copies agree, and when a
// pill count counts. The host does the pixel work (capture, cleanup, OCR, rotation, JPEG) and passes it in.
import { extractFields, agree, labelIdOf } from './label.js';

// The chosen reader first, then the device reader when it gives nothing or is not known here.
export async function readWith(readers, chosen) {
  const first = chosen !== 'device' && readers[chosen] ? await readers[chosen]() : null;
  return first ?? readers.device();
}

// Cloud Vision reads two differently made pictures: the sharpest colour frame, and the cleaned copy (aligned,
// averaged, enhanced). They misread in different places, so a field counts only when both agree. Without a cleaned
// copy, the two sharpest frames. Line boxes are scaled back to camera-frame pixels. Null: the device reader is used.
export async function readCloud(frames, used, post, encode, cleaned = null) {
  const picked = cleaned && used.length ? [frames[used[0]], cleaned] : used.slice(0, 2).map((index) => frames[index]);
  if (picked.length < 2) return null;
  const pages = await post(await Promise.all(picked.map(encode)));
  if (!pages) return null;
  const frameWidth = frames[0].width;
  const lines = pages.map((page) => {
    const k = page.width ? frameWidth / page.width : 1; // the picture sent may be larger or smaller than a frame
    const scaled = (b) => ({ x: b.x * k, y: b.y * k, w: b.w * k, h: b.h * k });
    return page.lines.map(({ text, score, box, size }) => ({ text, score, box: scaled(box), size: size == null ? size : size * k }));
  });
  return { lines, reading: agree(lines.map(extractFields)) };
}

// The two sharpest frames first: when both show the same number, that is the answer. When they differ, up to two
// more are asked, and a number counts only if at least two frames show it and no other number has as many
// (pill-count-flow). `count` is the full pockets of a whole strip, or a pill_present / no model's own count (which
// needs no strip outline); `empty` is the used pockets, for a model that cannot see full ones. No empty pocket is
// not reported: it cannot be told apart from no strip in view. `strips` is the most outlines either frame showed
// (0 from a detector that outlines none), so the app can ask to see just one. With neither, `why` says what to
// tell the person: 'unavailable' (the service), 'nothing_found', 'disagree', 'few_frames', or null when something
// was seen but not a whole strip.
const FRAMES_ASKED = 4;
// A frame with an approximate reading saw pockets too: it was unsure of one or two, so more frames are worth asking.
const sawPockets = (f) => f != null && (f.full?.length > 0 || f.empty?.length > 0 || Number.isInteger(f.count) || f.approx != null);

export async function countFrames(frames, used, post) {
  if (used.length < 2) return { count: null, empty: null, strips: 0, why: 'few_frames' };
  const size = { width: frames[0].width, height: frames[0].height };
  const votes = { count: new Map(), empty: new Map(), approx: new Map() };
  const approxOf = new Map(); // the vote key -> the reading it stands for
  const problems = [];
  const vote = (kind, n) => { if (n != null) votes[kind].set(n, (votes[kind].get(n) ?? 0) + 1); };
  const ranked = (kind) => [...votes[kind].values()].sort((a, b) => b - a);
  const decided = (kind) => { const [top = 0, next = 0] = ranked(kind); return top >= 2 && top > next; };
    const winner = (kind) => (decided(kind) ? [...votes[kind]].sort((a, b) => b[1] - a[1])[0][0] : null);
  const found = [];
  const order = used.slice(0, FRAMES_ASKED);
  // The two sharpest frames are asked together; only if they do not agree are the next two asked, together.
  const take = (f) => {
    found.push(f);
    // A pill_present / no model gives its own count, which needs no strip outline (decision 22).
    vote('count', Number.isInteger(f?.count) ? f.count : reliableCount(f, 1, size));
    vote('empty', f?.empty?.length > 0 || f?.emptyKnown ? f.empty.length : null); // a reader of every pocket can say none are empty
    if (f?.approx) { const key = `${f.approx.pills},${f.approx.empty},${f.approx.unsure}`; approxOf.set(key, f.approx); vote('approx', key); }
    if (f?.problem) problems.push(f.problem);
  };
  (await Promise.all(order.slice(0, 2).map((index) => post(frames[index])))).forEach(take);
  // Two frames showing the same approximate reading end the asking too: more frames would cost time for a small gain.
  const agree = votes.count.size === 1 ? decided('count') : votes.count.size === 0 && ((votes.empty.size === 1 && decided('empty')) || decided('approx'));
  if (!agree && found.some(sawPockets) && order.length > 2) (await Promise.all(order.slice(2).map((index) => post(frames[index])))).forEach(take); // two that saw nothing: more would not help
  const count = winner('count');
  const empty = winner('empty');
  const approx = count === null && decided('approx') ? approxOf.get(winner('approx')) : null;
  // The reason most frames gave no count, so the request can say what helps.
  const problem = count === null ? [...new Set(problems)].sort((a, b) => problems.filter((p) => p === b).length - problems.filter((p) => p === a).length)[0] : null;
  let why = null;
  if (count === null && empty === null) {
    if (found.some((f) => f == null)) why = 'unavailable';
    else if (!found.some(sawPockets)) why = 'nothing_found';
    else if (votes.count.size) why = 'disagree';
  }
  return { count, empty, ...(found.some((f) => f?.emptyKnown) && { emptyKnown: true }), strips: Math.max(0, ...found.map((f) => f?.strips ?? 0)), why, ...(approx && { approx }), ...(problem && { problem }) };
}

// Reads every copy upright and keeps what it finds. A strip can print the name along its length and the
// expiry across it, so each missing name or expiry is looked for at its own quarter turn: the averaged copy
// is read at each turn, and a turn that shows the field must be confirmed by a second copy at that turn.
// The turns are read one at a time and reading stops as soon as nothing is missing (`turns`: how many were read).
export async function readOriented(copies, read) {
  const upright = [];
  for (const copy of copies) upright.push(await read(copy, 0));
  const reading = agree(upright.map(extractFields));
  const missing = () => ['name', 'expiry'].filter((field) => !reading[field]);
  if (!missing().length) return { lines: upright, reading, turns: 0 };
  const probe = copies.find((c) => c.kind === 'averaged') ?? copies[0];
  const second = copies.find((c) => c.kind === 'enhanced' && c !== probe) ?? copies.find((c) => c !== probe);
  const used = [];
  let turns = 0;
  for (const turn of [1, 2, 3]) {
    if (!missing().length) break;
    const lines = await read(probe, turn);
    turns += 1;
    const t = { lines, fields: extractFields(lines), confirm: null };
    for (const field of missing()) {
      if (reading[field] || !t.fields[field]) continue;
      t.confirm ??= second ? await read(second, turn) : [];
      const agreed = agree([t.fields, extractFields(t.confirm)]);
      if (!agreed[field]) continue;
      // Anything else this turn confirms fills only what the upright reading left empty.
      for (const [key, value] of Object.entries(agreed)) {
        if (value !== null && !Array.isArray(value) && reading[key] == null) reading[key] = value;
      }
      if (!used.includes(t)) used.push(t);
    }
  }
  reading.labelId = labelIdOf(reading.name, reading.expiry);
  return { lines: [...upright, ...used.flatMap((t) => [t.lines, t.confirm])], reading, turns };
}

// A point in a copy turned `turn` quarter turns clockwise, back in the upright copy of size width x height.
export function unrotate({ x, y }, turn, width, height) {
  if (turn === 1) return { x: y, y: height - x };
  if (turn === 2) return { x: width - x, y: height - y };
  if (turn === 3) return { x: width - y, y: x };
  return { x, y };
}

// A count needs the whole strip in view and at least one full pocket, so a model that cannot see
// tablets never reports zero.
export function reliableCount(found, scale, size) {
  if (!found?.strip || !found.full.length) return null;
  const { x, y, w, h } = found.strip;
  const edge = 15;
  const whole = x / scale > edge && y / scale > edge && (x + w) / scale < size.width - edge && (y + h) / scale < size.height - edge;
  return whole ? found.full.length : null;
}
