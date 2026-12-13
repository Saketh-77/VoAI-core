// Reading again when the label is unclear: the move-the-strip instructions, retries, a photo, and reading everything printed.
// Part of the assistant (assistant.js): it shares the assistant's `hub` object (state, ports and the other parts).
import { loneDateOf } from './entries.js';
import { renderSegments, formatDate } from './templates.js';
import { cueFor, isHazy } from './guidance.js';
import { seg, complete, partlyRead, tilesFor, textAnswer } from './answers.js';

const MAX_ATTEMPTS = 3;
const DIRECTIONS = ['left', 'right', 'up', 'down'];

// The cue for a request to move the medicine. Camera fixes (hold still, wipe the lens) have none.
const moveHaptic = (action) => (DIRECTIONS.includes(action) ? 'move' : ['closer', 'farther'].includes(action) ? 'distance' : 'turn_over');

export function createTaskFlows(hub) {
  const { ports, state, stale, today, show, update, sayText } = hub;

  function instruction(cue, label) {
    const readable = label.name ?? (label.expiry ? formatDate(label.expiry, state.lang) : null);
    const segments = readable ? [seg('blur.readable', { name: readable })] : [];
    // What is missing comes first: an expiry date that is not there is "not found", not unreadable. A single
    // unlabelled date is said, but never as the expiry.
    segments.push(seg(label.expiry ? 'unreadable.name' : 'unreadable.expiry'));
    const lone = label.expiry ? null : loneDateOf(label.entries ?? []);
    if (lone) segments.push(seg('expiry.lone', { ...lone }));
    if (DIRECTIONS.includes(cue.action)) {
      segments.push(seg('blur.move', { direction: cue.action }));
      if (cue.slowly) segments.push(seg('blur.slowly'));
    } else {
      segments.push(seg(cue.action === 'closer' || cue.action === 'farther' ? `blur.${cue.action}` : 'cue.turn_over'));
    }
    return { segments, readable };
  }


  // After the last request: the final message, then back to the landing screen. What was read stays remembered.
  async function giveUp(task, turn) {
    state.task = null;
    const known = state.label?.reading;
    const final = known?.name && !known.expiry ? seg('retry.no_expiry', { name: known.name }) : seg('retry.final');
    await hub.prompt([final], { screen: '5b', tone: 'blur', asked: task.ctx.asked, attempt: MAX_ATTEMPTS, attempts: MAX_ATTEMPTS, final: true }, final.id === 'retry.no_expiry' ? 'caution' : 'stuck');
    if (!stale(turn)) show({ screen: '1' }, { remember: false });
  }


  // At most three requests for one question, of any kind: camera fixes first, then moving the medicine.
  async function retry(task, turn, result = null) {
    while (!stale(turn) && state.task === task) {
      if (!result) hub.look(task.ctx.asked);
      const read = result ?? await hub.readWithBudget(turn);
      result = null;
      if (stale(turn)) return;
      if (complete(read.reading, today())) {
        state.task = null;
        return hub.finishMedicine(task.intent, read.reading, turn, task.ctx);
      }
      const cue = cueFor(read.reading, read.quality, { frontCamera: read.frontCamera, previousHazy: task.hazy });
      task.hazy = isHazy(read.quality);
      const isCamera = cue.phase === 'camera';
      // Whatever has been read stays on the card while the rest is asked for.
      const tiles = partlyRead(read.reading) ? tilesFor(read.reading, today(), state.lang) : null;
      const attempts = MAX_ATTEMPTS;
      if (task.attempt >= attempts) return giveUp(task, turn);
      task.attempt += 1;
      if (isCamera) {
        task.last = { segments: [seg(`cue.${cue.action}`)], patch: { screen: task.attempt > 1 ? '5b' : '5', tone: 'blur', asked: task.ctx.asked, cue: cue.action, attempt: task.attempt, attempts, tiles } };
      } else {
        const { segments, readable } = instruction(cue, read.reading);
        task.last = {
          segments,
          haptic: moveHaptic(cue.action),
          patch: { screen: task.attempt === 1 ? '5' : '5b', tone: 'blur', asked: task.ctx.asked, readable, cue: cue.action, attempt: task.attempt, direction: DIRECTIONS.includes(cue.action) ? cue.action : null, attempts, tiles },
        };
      }
      await hub.prompt(task.last.segments, task.last.patch, task.last.haptic);
      if (stale(turn)) return;
      await hub.moveWait();
    }
  }


  async function takePhoto(turn) {
    const task = state.task;
    const attempts = MAX_ATTEMPTS;
    if (task.attempt < attempts) task.attempt += 1;
    const patch = { screen: '5c', tone: 'blur', asked: task.ctx.asked, attempt: task.attempt, attempts };
    show({ ...patch, countdown: 3, spoken: renderSegments([seg('photo.countdown')], state.lang) });
    const speaking = hub.speak([seg('photo.countdown')]);
    for (const n of [3, 2, 1]) {
      update({ countdown: n });
      await ports.sleep(1000);
      if (stale(turn)) return;
    }
    await speaking;
    const result = await hub.capture();
    if (stale(turn)) return;
    if (!complete(result.reading, today()) && task.attempt >= MAX_ATTEMPTS) return giveUp(task, turn);
    return retry(task, turn, result);
  }


  async function resumeTask(turn) {
    const task = state.task;
    if (task.last) {
      await hub.prompt(task.last.segments, task.last.patch, task.last.haptic);
      if (stale(turn)) return;
      await hub.moveWait();
    }
    return retry(task, turn);
  }


  // ---------- everything printed ----------
  async function readAll(turn, ctx) {
    const known = hub.remembered();
    let label = known?.reading;
    let start = ctx.textStart ?? 0;
    // One look, so a swapped strip is never read out as the old one, or without its own warning.
    if (label?.texts?.length) {
      hub.look(ctx.asked);
      ({ reading: label, ctx } = await hub.glance(turn, ctx));
      if (stale(turn)) return;
      if (hub.remembered() !== known) start = 0;
    }
    if (!label?.texts?.length) {
      hub.look(ctx.asked);
      const read = await hub.readWithBudget(turn);
      if (stale(turn)) return;
      label = read.reading;
    }
    const { segments, next } = textAnswer(label, start);
    await hub.deliver({ intent: 'identify', aspect: 'text', medicine: true, segments }, label, turn, ctx);
    if (stale(turn) || state.risk || next === null || hub.questionsWaiting()) return;
    const more = await hub.words([seg('text.more')]);
    if (stale(turn) || state.risk) return;
    state.offer = { aspect: 'text', friendly: true, start: next };
    update({ spoken: `${state.view.spoken} ${more}` });
    await sayText(more);
  }


  return { instruction, retry, takePhoto, resumeTask, readAll };
}
