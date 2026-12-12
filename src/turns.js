// Which utterance is answered now and which waits (voice-interaction, "Questions are answered in turn").
// Part of the assistant (assistant.js): it shares the assistant's `hub` object (state, ports and the other parts).
import { route, parseCommand, isConfirm, isNo, acknowledgement, clean } from './intent.js';
import { renderSegments } from './templates.js';
import { stop } from './haptics.js';
import { seg } from './answers.js';

const MAX_WAITING = 3;
const MOVE_WAIT_MS = 3000; // time to move the medicine before the next read

// A yes, no or okay rather than a question.
const isReply = (said) => Boolean(isConfirm(said) || acknowledgement(said))
  || (clean(said).split(' ').length <= 2 && isNo(said) && route(said).name === 'unknown');

// Only these, and commands, may stop an answer.
const isUrgent = ({ name, aspect }) => name === 'safety' && ['emergency', 'unwell'].includes(aspect);

export function createTurns(hub, respond) {
  const { ports, state } = hub;
  const questionsQueue = [];
  let reply = null; // a yes or okay held for the question it answers
  let overflow = false; // more was asked than can be held, and that is still to be said
  let busy = null; // the turn working out or speaking an answer
  let moving = null; // the turn waiting for the strip to be moved

  const asking = () => state.risk ?? state.offer;

  function dropQueue() {
    questionsQueue.length = 0;
    reply = null;
    overflow = false;
  }

  async function whileBusy(turn, work) {
    busy = turn;
    try {
      await work();
    } finally {
      // A turn that was cut in on leaves the queue to the one that cut in.
      if (turn === state.turn) {
        busy = null;
        await next();
      }
    }
  }

  function take(utterance) {
    const turn = (state.turn += 1);
    ports.stopSpeaking();
    stop(ports);
    state.cancelTimer?.();
    state.cancelTimer = null;
    return whileBusy(turn, () => respond(utterance, turn));
  }

  function next() {
    const held = reply;
    reply = null;
    if (held && held.asked === asking()) return take(held.utterance);
    if (!questionsQueue.length) return undefined;
    if (overflow) {
      overflow = false;
      state.notice = [state.notice, renderSegments([seg('queue.full')], state.lang)].filter(Boolean).join(' ');
    }
    return take(questionsQueue.shift());
  }

  async function hear({ text = '', sttLang = null, probability = null } = {}) {
    const said = text.trim();
    const utterance = { text: said, sttLang, probability };
    const name = parseCommand(said);
    // Switching the phone view must not cancel anything that is running.
    if (name === 'show_camera' || name === 'back_to_answer') return ports.panel?.(name);
    if (name || isUrgent(route(said))) {
      dropQueue();
      return take(utterance);
    }
    if (busy !== state.turn || moving === state.turn) return take(utterance);
    if (!said) return undefined;
    if (isReply(said)) {
      // While the risk question itself is being heard, the answer counts at once. Otherwise it waits for the
      // end of the sentence, and counts only for a question the person could have heard.
      if (state.risk?.heardTurn === state.turn) return take(utterance);
      if (state.risk ? state.risk.asked : state.offer) reply = { utterance, asked: asking() };
      return undefined;
    }
    if (questionsQueue.length < MAX_WAITING) questionsQueue.push(utterance);
    else overflow = true;
    return undefined;
  }

  // The app is waiting for the person, not answering: what is said now is acted on at once.
  async function moveWait() {
    const turn = state.turn;
    moving = turn;
    await ports.sleep(MOVE_WAIT_MS);
    if (moving === turn) moving = null;
  }

  return { hear, whileBusy, moveWait, dropQueue, questionsWaiting: () => questionsQueue.length > 0 };
}
