// Which utterance is answered now and which waits (voice-interaction). Each person has a queue: their entries
// in one list, kept in the order heard.
// Part of the assistant (assistant.js): it shares the assistant's `hub` object (state, ports and the other parts).
import { route, parseCommand, isConfirm, isNo, acknowledgement, clean } from './intent.js';
import { renderSegments } from './templates.js';
import { stop } from './haptics.js';
import { seg } from './answers.js';

const MAX_WAITING = 3; // for each person
const MOVE_WAIT_MS = 3000; // time to move the medicine before the next read

// A yes, no or okay rather than a question.
const isReply = (said) => Boolean(isConfirm(said) || acknowledgement(said))
  || (clean(said).split(' ').length <= 2 && isNo(said) && route(said).name === 'unknown');

// Questions about the medicine, its expiry or its pill count are answered first, whoever asked.
const goesFirst = (said) => ['identify', 'dose', 'safety'].includes(route(said).name);

// Only these, and commands, may stop an answer.
export const isUrgent = ({ name, aspect }) => name === 'safety' && ['emergency', 'unwell'].includes(aspect);

export function createTurns(hub, respond) {
  const { ports, state } = hub;
  const questionsQueue = []; // { utterance, speaker }
  let current = null; // whose queue is being worked through
  let serving = null; // who asked for the turn that ran last: a question it asked is theirs
  let heard = null; // the voice of that turn, when it could be told
  let reply = null; // a yes or okay held for the question it answers
  let overflow = false; // more was asked than can be held, and that is still to be said
  let busy = null; // the turn working out or speaking an answer
  let moving = null; // the turn waiting for the strip to be moved
  let after = null; // said while an expired warning was being spoken, to act on once it has been

  const asking = () => state.risk ?? state.offer;

  // A question is put to whoever's turn asked it. Turns change only in take(), so tag before that.
  function tag() {
    const question = asking();
    if (question && question.speaker === undefined) question.speaker = serving;
  }

  function dropQueue() {
    questionsQueue.length = 0;
    reply = null;
    after = null;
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
        state.warning = null;
        await next();
      }
    }
  }

  function take({ utterance, speaker, voice }) {
    tag();
    serving = speaker;
    heard = voice;
    const turn = (state.turn += 1);
    ports.stopSpeaking();
    stop(ports);
    state.cancelTimer?.();
    state.cancelTimer = null;
    return whileBusy(turn, () => respond(utterance, turn));
  }

  function takeAfter() {
    const entry = after;
    after = null;
    return takeNow(entry);
  }

  // `speaking` is the voice saying an expired warning. What waited for it runs as soon as it has been said,
  // and the rest of the old answer does not.
  async function heardOut(speaking) {
    const turn = state.turn;
    state.warning = turn;
    const result = await speaking;
    if (state.turn !== turn) return result;
    state.warning = null;
    if (!after) return result;
    await takeAfter();
    return 'cancelled';
  }

  function next() {
    if (after) return takeAfter();
    const held = reply;
    reply = null;
    if (held && held.asked === asking()) return take(held.entry);
    if (!questionsQueue.length) return undefined;
    if (overflow) {
      overflow = false;
      state.notice = [state.notice, renderSegments([seg('queue.full')], state.lang)].filter(Boolean).join(' ');
    }
    let at = questionsQueue.findIndex((entry) => goesFirst(entry.utterance.text));
    const jumped = at >= 0; // ahead of the rest, so the queue being worked through stays the current one
    if (!jumped) at = Math.max(0, questionsQueue.findIndex((entry) => entry.speaker === current));
    const [entry] = questionsQueue.splice(at, 1);
    if (!jumped) current = entry.speaker;
    return take(entry);
  }

  // Taken at once: this person's queue is the one being worked through from now.
  function takeNow(entry) {
    current = entry.speaker;
    return take(entry);
  }

  async function hear({ text = '', sttLang = null, probability = null, speaker = null } = {}) {
    const said = text.trim();
    const utterance = { text: said, sttLang, probability };
    const name = parseCommand(said);
    // Switching the phone view must not cancel anything that is running.
    if (name === 'show_camera' || name === 'back_to_answer') return ports.panel?.(name);
    const entry = { utterance, speaker: speaker ?? current, voice: speaker }; // no tag: the person being served
    const meant = route(said);
    if (name || isUrgent(meant)) {
      // An expired warning is heard to its end: only an emergency cuts it off.
      if (state.warning === state.turn && meant.aspect !== 'emergency') {
        // A call for help is not replaced by a command that follows it.
        if (!after || !isUrgent(route(after.utterance.text))) {
          dropQueue();
          after = entry;
        }
        return undefined;
      }
      dropQueue();
      return takeNow(entry);
    }
    const answering = Boolean(said) && isReply(said);
    tag();
    // A yes from another voice does not answer what one person was asked. An untagged one counts.
    if (answering && speaker && asking()?.speaker && speaker !== asking().speaker) return undefined;
    // An "okay" nobody was asked for: it means "read again now" for whoever is being helped, or nothing at all.
    if (answering && !asking()) {
      if (state.task) entry.speaker = serving;
      else if (moving === state.turn) return undefined; // the wait for the medicine to move goes on
    }
    if (busy !== state.turn || moving === state.turn) return takeNow(entry);
    if (!said) return undefined;
    if (answering) {
      // While the risk question itself is being heard, the answer counts at once. Otherwise it waits for the
      // end of the sentence, and counts only for a question the person could have heard.
      if (state.risk?.heardTurn === state.turn) return takeNow(entry);
      if (state.risk ? state.risk.asked : state.offer) reply = { entry, asked: asking() };
      return undefined;
    }
    const mine = questionsQueue.filter((e) => e.speaker === entry.speaker);
    if (mine.length >= MAX_WAITING) {
      overflow = true;
      // A medicine question is not turned away for other talk: it takes the place of the newest of that.
      const other = goesFirst(said) && mine.findLast((e) => !goesFirst(e.utterance.text));
      if (!other) return undefined;
      questionsQueue.splice(questionsQueue.indexOf(other), 1);
    }
    questionsQueue.push(entry);
    return undefined;
  }

  // The app is waiting for the person, not answering: what is said now is acted on at once.
  async function moveWait() {
    const turn = state.turn;
    moving = turn;
    await ports.sleep(MOVE_WAIT_MS);
    if (moving === turn) moving = null;
  }

  // What is being answered was said by someone other than the person the open question was put to.
  const otherVoice = () => Boolean(asking()?.speaker && heard && heard !== asking().speaker);

  return { hear, whileBusy, moveWait, dropQueue, heardOut, otherVoice, questionsWaiting: () => questionsQueue.length > 0 };
}
