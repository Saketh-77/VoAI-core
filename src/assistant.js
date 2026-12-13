// The one pipeline for every spoken turn:
// transcript -> language -> command / intent -> camera and label -> safety rules -> screen + speech -> session memory.
// All hardware and network access comes in through `ports`, so whole conversations run in tests.
import { route, namedLanguage, isConfirm, parseCommand, likelyAspect, clean, agrees, confirmsRisk } from './intent.js';
import { detectLanguage, nextLanguage, replyLanguage } from './language.js';
import { loadReplyText, renderSegments } from './templates.js';
import { evaluate, isMedicalAdvice } from './safety.js';
import { classify } from './expiry.js';
import { blankView } from './contract.js';
import { play } from './haptics.js';
import { createTurns, isUrgent } from './turns.js';
import { emptyReading } from './label.js';
import { createAgentClient } from './agent-client.js';
import { createLabelSession } from './label-session.js';
import { createOffers } from './offers.js';
import { createRiskCheck } from './risk-check.js';
import { createTaskFlows } from './task-flows.js';
import { createShelfAnswers } from './shelf-answers.js';
import { createPathSession } from './path-session.js';
import { seg, complete, memorable, namesAnotherMedicine, tilesFor, countFrom, approxFrom, composeMedicine, saidTaken, expiryMissing } from './answers.js';

const MEMORY_SIZE = 20;
const TASK_SCREENS = ['reading', '2', '3', '4', '5', '5b', '5c'];
const OWN_CAMERA = ['2', '5', '5b', '5c']; // these already show the camera and their own progress
const DIALOG_SIZE = 12; // turns of the conversation the agent sees when deciding
const CLOUD_HISTORY = 4; // cloud questions and answers kept per task
const AFTER_SPEECH_MS = 150; // silence between a sentence and the cue that follows it
// The cue for each request made while counting; the others have none.
const COUNT_HAPTIC = { count_clear_side: 'turn_over', show_print: 'turn_over', one_strip: 'several' };

// What to ask for when no count was found, by why (pill-count-flow). Each says what can help; with no why the
// request is for the entire strip, as before.
const COUNT_REQUEST_FOR = {
  nothing_found: () => ({ cue: 'count_clear_side', segments: [seg('count.turn_strip')] }),
  disagree: () => ({ cue: 'count_steady', segments: [seg('count.hold_still')] }),
  few_frames: () => ({ cue: 'count_steady', segments: [seg('count.hold_still_light')] }),
  // By the reason a reading gave no count (decision 15); a detector that names none is asked about by `why`, as before.
  blurry: () => ({ cue: 'count_steady', segments: [seg('count.hold_still_light')] }),
  unclear: () => ({ cue: 'count_steady', segments: [seg('count.glare')] }),
};

export function createAssistant(ports, { lang = 'en' } = {}) {
  const state = {
    lang, turn: 0, view: blankView(lang), history: [],
    pinned: false, // set once the user names a language: no automatic switching after that
    speechLang: null, // the language speech recognition is set to; null while it detects automatically
    spoken: lang, // the language the user speaks; lang is the one we answer in, which is Hindi when the spoken one cannot be voiced
    toldFallback: new Set(), // spoken languages already told that Hindi stands in
    notice: '', // that notice, waiting to be spoken in front of the next answer (one voice request, not two)
    holdNotice: false, // true on a turn whose answer is urgent: nothing goes in front of it
    risk: null, // { text, view, name, asked, reasked }
    unclear: 0, // step reached in the noisy-speech ladder
    offer: null, // { aspect } while "Do you want to know ...?" waits for a yes
    task: null, // a retry the user can interrupt and come back to
    again: null, // runs the current question again, if it is paused while the label is being read
    paused: null,
    lastLabel: null, memory: [], cancelTimer: null,
    cloudHistory: { scene: [], general: [] }, // questions and answers sent back as context for follow-ups
    followUp: null, // 'scene' or 'general' right after such an answer: an unmatched question continues it
    told: new Set(), // what has been said about the strip this session: 'all' (what it is), 'expiry', 'count'
    lastVerdict: null, stillTurn: null,
    label: null, // { reading, at, count }: everything read from the strip in front of the camera, gathered across reads
    dialog: [], // the last turns, { role: 'user'|'assistant', text }, for the conversation agent
    heard: '', // what the user said last
    agentDownTurn: null, // a turn on which the agent did not answer: it keeps to the rules and fixed sentences
    switchedTurn: null, // the turn on which a different strip was found; its first answer says so
    modelReads: new Map(), // the model's reading of a label's text, by that text
    shelf: new Map(), // every medicine shown in the session, by name: the label entry itself, so it stays current
  };
  const stale = (turn) => turn !== state.turn;
  const today = () => ports.today();

  function show(patch, { remember = true } = {}) {
    const view = { ...blankView(state.lang), ...patch, lang: state.lang };
    if (view.screen !== 'path') hub.offPath(view); // only the path screen has a path key; leaving it closes its camera
    if (remember && view.screen !== state.view.screen && !['1b', '5d', 'reading', 'path'].includes(state.view.screen)) state.history.push(state.view);
    state.view = view;
    ports.onView({ ...view });
  }
  const update = (patch) => show({ ...state.view, ...patch }, { remember: false });
  const remember = (role, text) => {
    if (!String(text ?? '').trim()) return;
    state.dialog.push({ role, text: String(text).slice(0, 500) });
    if (state.dialog.length > DIALOG_SIZE) state.dialog.shift();
  };
  const sayText = (text, onStart) => {
    remember('assistant', text);
    ports.using('spoken_replies');
    const warning = renderSegments([seg('warn.expired')], state.lang);
    const held = state.holdNotice || text.startsWith(warning);
    const notice = held ? '' : state.notice;
    state.notice = held ? state.notice : '';
    const said = ports.say(notice ? `${notice} ${text}` : text, state.lang, onStart);
    // Cut off before it was heard: the notice goes in front of the next answer instead.
    const spoken = notice ? Promise.resolve(said).then((result) => { if (result === 'cancelled' && !state.notice) state.notice = notice; return result; }) : said;
    return text.includes(warning) ? hub.heardOut(spoken) : spoken;
  };
  // A cue and its silence, then the sentence. Not said if the user spoke during the cue.
  const sayCued = async (text, cue, turn = state.turn) => {
    if (cue === 'expired') state.warning = turn;
    if (cue && ports.haptic) {
      await play(ports, cue);
      if (stale(turn)) return 'cancelled';
    }
    return sayText(text);
  };
  const agentOn = () => Boolean(ports.agent) && state.agentDownTurn !== state.turn;

  const hub = { ports, state, stale, today, show, update, remember, sayText, sayCued, agentOn };
  Object.assign(hub, createAgentClient(hub), createLabelSession(hub), createOffers(hub), createRiskCheck(hub), createTaskFlows(hub), createShelfAnswers(hub), createPathSession(hub));
  const { askRisk, capture, countInBackground, countOnce, decide, labelNow, newStrip, noteTold, offerNext, prompt, readAll, readWithBudget, glance, readyOffer, remembered, rememberedCount, repeatRisk, resumeTask, retry, sayUnseen, shelfQuestion, speak, takePhoto, words } = hub;

  // The landing screen only waits. Before a label is read, move to a screen that shows the camera.
  function look(asked) {
    if (OWN_CAMERA.includes(state.view.screen) && !state.view.final) return;
    show({ screen: 'reading', asked });
  }

  // Every answer goes through here: rules first, then screen and speech.
  async function deliver(draft, label, turn, { asked = null, prefix = [], count = null, offering = false } = {}) {
    const announce = draft.medicine && state.switchedTurn === turn; // only on the turn the switch was found
    const verdict = evaluate(announce ? { ...draft, segments: [seg('strip.different'), ...draft.segments] } : draft, label, today());
    if (verdict.expired === true) state.warning = turn; // from before the wording: the warning is on its way
    const offer = offering ? readyOffer(draft, verdict, label, count) : null;
    const offerSegment = offer ? seg(`confirm.${offer}`) : null;
    const lead = verdict.plan.segments.findIndex((s) => s.id === 'warn.expired') + 1; // nothing goes in front of the warning
    const segments = [...verdict.plan.segments.slice(0, lead), ...prefix, ...verdict.plan.segments.slice(lead), ...(offerSegment ? [offerSegment] : [])];
    const text = await words(segments, draft.intent, offerSegment ? [offerSegment] : []);
    if (stale(turn)) return;
    const emergency = draft.aspect === 'emergency';
    state.lastVerdict = verdict;
    noteTold(state.told, draft, label, count);
    state.followUp = ['scene', 'general'].includes(draft.intent) ? draft.intent : null;
    const earlier = state.risk;
    const tone = emergency ? 'emergency' : verdict.expired === true ? 'warn' : 'ok';
    // Nothing is added to an emergency or an "I feel unwell" answer: no cue, and no older check.
    const urgent = ['emergency', 'unwell'].includes(draft.aspect);
    const cue = urgent ? null : verdict.expired === true ? 'expired' : expiryMissing(label, segments) ? 'caution' : null;
    show({
      screen: tone === 'ok' ? '3' : '4', tone, asked, spoken: text, dial: emergency ? '108' : null,
      tiles: draft.medicine && label ? tilesFor(label, today(), state.lang, count ?? rememberedCount(label)) : null,
    });
    if (verdict.requiresConfirmation) {
      // A new dosage or expiry answer starts its own check and drops the older one.
      state.risk = { text: renderSegments(verdict.plan.segments, state.lang), view: { ...state.view }, name: label?.name ?? null, asked: false, reasked: false, cue };
    }
    if (offer) state.offer = { aspect: offer, friendly: true }; // so a "yes" to the offer is understood
    const result = await sayCued(text, cue, turn);
    if (result === 'end' && !urgent && count >= 1 && count <= 10 && ports.haptic && !stale(turn)) {
      await ports.sleep(AFTER_SPEECH_MS);
      if (!stale(turn)) await play(ports, 'count', count);
    }
    if (stale(turn) || result === 'cancelled' || !state.risk) return { offered: Boolean(offer) };
    // An older check waits for the answer after an urgent one.
    if (verdict.requiresConfirmation) await askRisk(turn);
    else if (urgent) return;
    else if (state.risk === earlier && !earlier.reasked) {
      earlier.reasked = true;
      await askRisk(turn, earlier.name ? 'risk.reask' : 'risk.question');
    } else if (state.risk === earlier) await repeatRisk();
  }

  // ---------- medicine answers ----------
  async function finishMedicine(intent, label, turn, ctx) {
    if (namesAnotherMedicine(ctx.text, label)) {
      const spoken = clean(ctx.text).match(/\b([a-z]{4,})\s?(\d{3,4})\b/);
      return spoken ? sayUnseen(`${spoken[1][0].toUpperCase()}${spoken[1].slice(1)} ${spoken[2]}`) : unclearStep(ctx.text, turn, intent.aspect ?? 'dose');
    }
    const key = `${intent.name}/${intent.aspect}/${clean(ctx.text)}`;
    const hit = memorable(intent) && label.labelId ? state.memory.find((m) => m.labelId === label.labelId && m.key === key) : null;
    const draft = hit?.plan ?? composeMedicine({ ...intent, detail: ctx.detail ?? ctx.text }, label, today());
    if (!hit && memorable(intent) && label.labelId) {
      state.memory.push({ labelId: label.labelId, key, plan: draft });
      if (state.memory.length > MEMORY_SIZE) state.memory.shift();
    }
    countInBackground();
    const delivered = await deliver(draft, label, turn, { ...ctx, offering: true });
    if (delivered?.offered) return;
    return offerNext(label, turn);
  }

  async function medicine(intent, turn, ctx) {
    const known = remembered();
    if (known && complete(known.reading, today()) && !namesAnotherMedicine(ctx.text, known.reading)) {
      // Every medicine question takes one look, so a swapped strip is never answered with the old one's details:
      // a different strip replaces the remembered one, otherwise memory answers. No request to move the strip.
      look(ctx.asked);
      const again = await glance(turn, ctx);
      if (stale(turn)) return;
      if (complete(again.reading, today())) return finishMedicine(intent, again.reading, turn, again.ctx);
      state.task = { intent, ctx, attempt: 0, hazy: false, last: null };
      return retry(state.task, turn, again);
    }
    look(ctx.asked);
    const first = await readWithBudget(turn);
    if (stale(turn)) return;
    if (complete(first.reading, today())) return finishMedicine(intent, first.reading, turn, ctx);
    state.task = { intent, ctx, attempt: 0, hazy: false, last: null };
    return retry(state.task, turn, first);
  }

  async function count(turn, ctx) {
    ports.using('tablet_counting');
    const known = remembered();
    if (known?.counting) await known.counting;
    if (stale(turn)) return;
    // The warning comes from the label, so a label read earlier takes one look before anything is counted: a
    // swapped strip is never answered as the old one.
    if (known && !known.unread) {
      look(ctx.asked);
      ({ ctx } = await glance(turn, ctx));
      if (stale(turn)) return;
    }
    if (known && state.label === known && typeof known.count === 'number' && complete(known.reading, today())) {
      // Two strips of one medicine share a name and expiry; only the count tells them apart. A taken tablet
      // clears the remembered count, so a smaller number after "I took one" never lands here.
      const fresh = countFrom(await countOnce(), known.reading);
      if (stale(turn)) return;
      if (fresh && fresh.n !== known.count) {
        state.label = { ...known, at: ports.now(), count: fresh.n, countSegments: fresh.segments, counting: null, countTried: true, countAsked: false };
        newStrip();
      }
      const entry = state.label;
      const n = entry.count;
      const segments = entry.countSegments ?? [n === 1 ? seg('count.visible_one') : seg('count.visible', { n })];
      await deliver({ intent: 'identify', aspect: 'count', medicine: true, segments }, entry.reading, turn, { ...ctx, count: n });
      return offerNext(entry.reading, turn);
    }
    look(ctx.asked);
    // Count first: the label is not read for this answer (vision-model-pill-count). A label read earlier still speaks first.
    // With no label read, a stand-in entry keeps the one-request rule and the count for this strip.
    state.label ??= { reading: emptyReading(), at: ports.now(), count: undefined, counting: null, countTried: false, countAsked: false, unread: true };
    const label = state.label.reading;
    let result = await countOnce();
    let counted = countFrom(result, labelNow(label));
    // Used pockets seen but not how many the strip holds: one silent read of the label for the printed pack size.
    if (!counted && ports.countTablets && result?.empty != null && !(result.strips > 1) && !labelNow(label).packCount) {
      await capture();
      if (stale(turn)) return;
      counted = countFrom(result, labelNow(label));
    }
    if (stale(turn)) return;
    // One request for a strip in a session. Asked again about the same strip, the app has just looked again
    // and answers honestly with no request. With no counter available, or a counting service that is not
    // working, asking cannot help at all (pill-count-flow).
    const serviceDown = result?.why === 'unavailable';
    // A few unclear pockets already have an answer ("at least N"): asking again would only cost the person time.
    if (!counted && !approxFrom(result) && ports.countTablets && !serviceDown && !state.label?.countAsked) {
      if (state.label) state.label.countAsked = true;
      const several = result?.strips > 1;
      // Used cells are seen but not how many the strip holds: read the printed side, then work it out.
      const needTotal = !several && result?.empty != null && !labelNow(label).packCount;
      const request = several ? { cue: 'one_strip', segments: [seg('count.one_strip')] }
        : needTotal ? { cue: 'show_print', segments: [seg('count.need_total', { empty: result.empty })] }
          : COUNT_REQUEST_FOR[result?.problem]?.() ?? COUNT_REQUEST_FOR[result?.why]?.() ?? { cue: 'show_strip', segments: [seg('count.show_strip')] };
      await prompt(request.segments, { screen: '5', tone: 'blur', asked: ctx.asked, cue: request.cue }, COUNT_HAPTIC[request.cue]);
      if (stale(turn)) return;
      await hub.moveWait();
      if (stale(turn)) return;
      if (needTotal) await capture(); // the pack size joins the remembered label
      else result = await countOnce();
      if (stale(turn)) return;
      counted = countFrom(result, labelNow(label));
    }
    if (stale(turn)) return;
    const seen = counted?.n ?? null;
    ports.log({ stage: 'count', outcome: counted ? 'ok' : 'error', turnId: state.turn, detail: { count: seen, empty: result?.empty ?? null, strips: result?.strips ?? null } });
    if (counted && state.label) Object.assign(state.label, { count: counted.n, countSegments: counted.segments });
    const failed = result?.strips > 1 ? seg('count.several')
      : approxFrom(result) ?? (result?.empty != null ? seg('count.used_only', { empty: result.empty })
        : serviceDown ? seg('count.why_unavailable') : seg('count.give_up'));
    const segments = counted ? counted.segments : [failed];
    await deliver({ intent: 'identify', aspect: 'count', medicine: true, segments }, labelNow(label), turn, { ...ctx, count: seen });
    if (seen !== null) await offerNext(labelNow(label), turn);
    else if (!stale(turn)) show({ screen: '1' }, { remember: false }); // no count: back to the start
  }

  // ---------- safety events ----------
  // Help first: nothing waits for the camera. The label is read afterwards for a warning or notice.
  async function urgent(aspect, segments, turn, ctx) {
    const known = state.lastLabel;
    const knownWindow = known ? classify(known.expiry, today()) : 'unknown';
    await deliver({ intent: 'safety', aspect, medicine: Boolean(known), segments }, known, turn, ctx);
    if (stale(turn) || knownWindow === 'expired') return;
    // Read again even when a label is known: it may be a different strip by now.
    const { reading: label } = await capture();
    if (stale(turn)) return;
    const window = classify(label.expiry, today());
    const alreadySaid = window === knownWindow && label.labelId === known?.labelId;
    if (!['expired', 'week', 'month'].includes(window) || alreadySaid) return;
    const isExpired = window === 'expired';
    const text = renderSegments([seg(isExpired ? 'warn.expired' : `notice.${window}`)], state.lang);
    update({
      spoken: `${state.view.spoken} ${text}`,
      tiles: tilesFor(label, today(), state.lang),
      ...(isExpired ? { screen: '4', tone: state.view.tone === 'emergency' ? 'emergency' : 'warn' } : {}),
    });
    if (!isExpired) return sayText(text);
    state.risk = { text, view: { ...state.view }, name: label.name, asked: false, reasked: false, cue: 'expired' };
    if (await sayCued(text, 'expired', turn) !== 'cancelled' && !stale(turn)) await askRisk(turn);
  }

  async function safety(intent, turn, ctx) {
    if (intent.aspect === 'emergency') {
      let opened = false;
      try {
        opened = ports.dial('108');
      } catch { /* the instruction is spoken whatever the dialer does */ }
      return urgent('emergency', [seg('safety.emergency'), seg(opened ? 'dial.trying' : 'dial.manual')], turn, ctx);
    }
    if (intent.aspect === 'unwell') return urgent('unwell', [seg('help.unwell')], turn, ctx);
    const plan = (segments, medicineAnswer = true) => ({ intent: 'safety', aspect: intent.aspect, medicine: medicineAnswer, segments });
    if (intent.aspect === 'which_take') return deliver(plan([seg('rec.none')], false), null, turn, ctx);
    if (['took', 'took_more'].includes(intent.aspect) && state.label) Object.assign(state.label, { count: undefined, countSegments: undefined, countTried: false }); // the strip has changed
    look(ctx.asked);
    const { reading: label, ctx: told } = await glance(turn, ctx);
    if (stale(turn)) return;
    if (intent.aspect === 'took') return deliver(plan([seg('took.ack')]), label, turn, told);
    if (intent.aspect === 'took_more') {
      const left = countFrom(await countOnce(), label)?.n ?? null;
      if (stale(turn)) return;
      const counted = left === null ? seg('more.cant_tell') : left === 1 ? seg('count.visible_one') : seg('count.visible', { n: left });
      return deliver(plan([saidTaken(ctx.text), counted, seg('more.advise')]), label, turn, { ...told, count: left });
    }
    const printed = label.warnings.length
      ? [seg('safety.printed', { text: label.warnings.join('. ') }), seg('safety.ask')]
      : [seg('safety.cannot_tell')];
    return deliver(plan(printed), label, turn, told);
  }

  // ---------- cloud: surroundings and general questions only ----------
  async function cloud(intent, turn, ctx) {
    ports.using(intent.name === 'scene' ? 'surroundings' : 'general_questions');
    const offline = intent.name === 'scene' ? 'scene.offline' : 'general.offline';
    const status = ports.cloudState();
    let segment = seg(offline);
    if (status.enabled && status.keyConfigured && status.online) {
      const reply = await ports.cloud({
        task: intent.name, lang: state.lang, text: ctx.text, image: intent.name === 'scene',
        history: [...state.cloudHistory[intent.name]], // a copy; never medicine questions
      });
      if (stale(turn)) return;
      if (reply.text && isMedicalAdvice(reply.text)) segment = seg('cloud.blocked');
      else if (reply.text) {
        segment = seg('cloud.text', { text: reply.text });
        state.cloudHistory[intent.name].push({ question: ctx.text, answer: reply.text });
        if (state.cloudHistory[intent.name].length > CLOUD_HISTORY) state.cloudHistory[intent.name].shift();
      }
    }
    return deliver({ intent: intent.name, aspect: null, medicine: false, segments: [segment] }, null, turn, ctx);
  }

  function answer(intent, turn, ctx) {
    state.again = (next) => answer(intent, next, ctx);
    if (intent.name === 'scene' || intent.name === 'general') return cloud(intent, turn, ctx);
    if (intent.name === 'safety') return safety(intent, turn, ctx);
    if (intent.name === 'identify' && intent.aspect === 'count') return count(turn, ctx);
    if (intent.name === 'identify' && intent.aspect === 'text') return readAll(turn, ctx);
    if (intent.name === 'identify' && intent.aspect === 'nutrition') {
      look(ctx.asked);
      return capture().then(({ reading: label }) => stale(turn) ? null : deliver({
        intent: 'identify', aspect: 'nutrition', medicine: false,
        segments: [label.nutrition.length ? seg('nutrition.rows', { text: label.nutrition.join(', ') }) : seg('nutrition.none')],
      }, label, turn, ctx));
    }
    return medicine(intent, turn, ctx);
  }

  // ---------- unclear speech ----------
  async function unclearStep(text, turn, likely) {
    state.unclear += 1;
    const base = { screen: '2', asked: text || null };
    if (state.unclear === 1) return prompt([seg('unclear.repeat')], { ...base, step: 2 });
    if (state.unclear === 2) {
      look(base.asked);
      const { reading: label } = await capture();
      if (stale(turn)) return;
      const aspect = likely ?? likelyAspect(text);
      const isExpired = classify(label.expiry, today()) === 'expired';
      const segments = label.name
        ? [seg('unclear.label', { name: label.name }), ...(label.expiry ? [seg('expiry.date', { ...label.expiry })] : [seg('unreadable.expiry')])]
        : [seg('unclear.no_label')];
      if (!isExpired) segments.push(seg(aspect ? `confirm.${aspect}` : 'unclear.again'));
      // An expired label goes through the safety rules like any other answer.
      if (isExpired) return deliver({ intent: 'identify', aspect: 'all', medicine: true, segments }, label, turn, { asked: base.asked });
      state.offer = aspect ? { aspect } : null;
      const verdict = evaluate({ intent: 'identify', aspect: 'all', medicine: Boolean(label.name), segments }, label, today());
      return prompt(verdict.plan.segments, { ...base, step: 3, tiles: label.name ? tilesFor(label, today(), state.lang) : null }, expiryMissing(label, segments) ? 'caution' : null);
    }
    state.offer = null;
    return prompt([seg('unclear.again')], { ...base, step: 3 });
  }

  async function unclear(text, turn) {
    if (state.unclear === 0 && clean(text)) {
      // Cross-check: words that match the label resolve the doubt.
      state.again = (next) => unclear(text, next);
      look(text);
      const { reading: label } = await capture();
      if (stale(turn)) return;
      const heard = clean(text).split(' ');
      if (label.name && clean(label.name).split(' ').some((w) => w.length >= 4 && heard.includes(w))) {
        return answer({ name: 'identify', aspect: 'all' }, turn, { text, asked: text });
      }
    }
    return unclearStep(text, turn);
  }
  // ---------- commands ----------
  const taskOpen = () => Boolean(state.risk || state.task || (!state.view.final && ['reading', '2', '5', '5b', '5c', '5d'].includes(state.view.screen)));

  async function command(name, turn) {
    hub.dropQueue(); // also when it is the model that heard the command
    if (name === 'stop') {
      state.task = null;
      state.offer = null;
      // Not left on a screen that says work is going on. An answer, and an unanswered risk question, stay.
      if (OWN_CAMERA.includes(state.view.screen) || ['reading', 'path'].includes(state.view.screen)) show({ screen: '1' }, { remember: false });
      return;
    }
    if (name === 'start_over') {
      Object.assign(state, {
        risk: null, unclear: 0, offer: null, task: null, paused: null, history: [], label: null,
        lastLabel: null, memory: [], cloudHistory: { scene: [], general: [] }, followUp: null, told: new Set(), toldFallback: new Set(), notice: '', dialog: [],
        shelf: new Map(),
      });
      return show({ screen: '1' }, { remember: false });
    }
    if (name === 'back') {
      state.task = null;
      state.offer = null;
      const previous = state.history.pop() ?? blankView(state.lang);
      if (previous.screen === '1') state.risk = null;
      return show({ ...previous, risk: false, countdown: null }, { remember: false });
    }
    if (name === 'later') {
      if (!TASK_SCREENS.includes(state.view.screen)) return;
      state.paused = { view: { ...state.view }, task: state.task, again: state.view.screen === 'reading' ? state.again : null };
      state.task = null;
      return prompt([seg('paused')], { screen: '5d' });
    }
    if (name === 'continue') {
      if (!state.paused) return state.task ? resumeTask(turn) : undefined;
      const { view, task, again } = state.paused;
      state.paused = null;
      state.task = task;
      if (task) return resumeTask(turn);
      if (again) return again(turn); // paused while reading: read again and answer the same question
      show({ ...view, risk: false }, { remember: false });
      await sayCued(view.spoken, view.tone === 'warn' ? 'expired' : null, turn);
      if (!stale(turn) && state.risk) await askRisk(turn);
      return;
    }
    if (name === 'take_photo') return state.task ? takePhoto(turn) : unclear('take photo', turn);
    // "next" and "open settings" wait until the task is finished.
    if (taskOpen()) return prompt([seg('finish.first')], { screen: '1b' });
    if (name === 'open_settings') show({ screen: '6' });
  }
  const MEDICINE_ASPECTS = ['all', 'expiry', 'composition', 'describe', 'detail', 'count', 'text'];

  // The reply language follows the spoken one; Hindi stands in for a language we cannot voice, and the user is told once.
  async function follow(spoken) {
    state.spoken = spoken;
    state.lang = replyLanguage(spoken);
    await loadReplyText(state.lang);
    if (state.lang === spoken || state.toldFallback.has(spoken)) return [];
    state.toldFallback.add(spoken);
    return [seg('lang.fallback')];
  }

  async function setLanguage(code, turn) {
    const notice = await follow(code);
    state.pinned = true;
    state.speechLang = code;
    ports.setSpeechLanguage?.(code); // recognition is set to the named language
    update({});
    await speak([seg('lang.changed'), ...notice]);
    if (stale(turn)) return;
    if (state.task) return resumeTask(turn);
    if (state.risk) await askRisk(turn);
  }

  // The model talking with the user. The risk question still waits for its answer; a move request carries on.
  async function converse(say, turn) {
    if (state.risk) return state.risk.asked ? repeatRisk() : askRisk(turn);
    state.offer = null;
    state.unclear = 0;
    const task = state.task;
    update({ spoken: say });
    await sayText(say);
    if (task && state.task === task && !stale(turn)) return retry(task, turn);
  }

  // One turn: what was said, answered. turns.js decides when it runs.
  async function respond({ text: said, sttLang, probability }, turn) {
    const name = parseCommand(said);
    if (name) return command(name, turn);

    const named = route(said);
    if (named.name === 'language') return setLanguage(namedLanguage(said), turn);
    const urgent = named.name === 'safety' && ['emergency', 'unwell'].includes(named.aspect);
    state.holdNotice = urgent;
    // Short Latin-script replies such as "yes" or "Avunu" do not switch the language.
    if (!state.pinned && !isConfirm(said) && (clean(said).split(' ').length > 2 || /[^\u0000-\u007f]/.test(said))) {
      const notice = await follow(nextLanguage(state.spoken, detectLanguage(said, sttLang, probability), null));
      // Automatic recognition writes Indian languages in English letters, so once one is found, recognition
      // is set to it and later questions come back in its own script.
      if (state.spoken !== 'en' && state.speechLang !== state.spoken) {
        state.speechLang = state.spoken;
        ports.setSpeechLanguage?.(state.spoken);
      }
      // Said at the front of the answer, in the same voice request: a request of its own would delay the answer.
      if (notice.length) state.notice = [state.notice, renderSegments(notice, state.lang)].filter(Boolean).join(' ');
    }

    if (!urgent && hub.pathMode(said)) return hub.pathTurn(said, turn); // whole path sentences, before the model
    // Help comes first: emergency and unwell words never wait for the model.
    const decision = urgent || !said ? null : await decide(said);
    state.heard = said;
    remember('user', said);
    if (stale(turn)) return;
    if (decision?.command) return command(decision.command, turn);
    if (decision?.language) return setLanguage(decision.language, turn);
    if (decision?.say) return converse(decision.say, turn);

    const intent = decision?.intent ?? (decision?.answer ? { name: decision.answer, aspect: null } : named);
    const yes = decision?.answer ? decision.answer === 'yes' : null; // null: judged from the words themselves
    // A medicine shown earlier, named or found by a date, is answered from the shelf without the camera; such a
    // question is a request even when no keyword rule knows it.
    const shelved = shelfQuestion(intent, decision, said);
    const notARequest = !shelved && ['unknown', 'yes', 'no', 'acknowledge'].includes(intent.name);
    const forHelp = isUrgent(intent); // "yes, chest pain" is a call for help, not an answer
    if (state.risk) {
      if (!forHelp && state.risk.asked && !hub.otherVoice() && (yes ?? confirmsRisk(said))) {
        state.risk = null;
        state.unclear = 0;
        show({ screen: '1' });
        await speak([seg('risk.ok')]);
        return;
      }
      if (notARequest) return state.risk.asked ? repeatRisk() : askRisk(turn);
    }

    const ctx = { text: decision?.text ?? said, asked: said || null, prefix: [], ...(decision?.detail ? { detail: decision.detail } : {}) };

    if (state.offer) {
      const { aspect, friendly, start } = state.offer;
      state.offer = null;
      if (!forHelp && !hub.otherVoice() && (yes ?? agrees(said))) {
        state.unclear = 0;
        const wanted = aspect === 'dose' ? { name: 'dose', aspect: null } : { name: 'identify', aspect };
        if (friendly) return answer(wanted, turn, { ...ctx, textStart: start });
        return answer(wanted, turn, { ...ctx, prefix: [seg('heard.you_said', { text: said })] });
      }
      if (friendly && notARequest) return speak([seg('offer.declined')]);
      if (notARequest) {
        state.unclear = 3;
        return prompt([seg('unclear.again')], { screen: '2', asked: said, step: 3 });
      }
    }

    // While the app waits for the medicine to move, "okay" or an unclear sound means "read again now".
    if (state.task && notARequest) return retry(state.task, turn);
    if (shelved) {
      state.unclear = 0;
      state.task = null;
      return shelved(turn, ctx);
    }
    if (intent.name === 'unknown' && state.followUp && !state.task && !state.offer) return answer({ name: state.followUp, aspect: null }, turn, ctx);
    // An acknowledgement is answered like a person would, with no label read and no "I couldn't hear".
    if (intent.name === 'acknowledge' || decision?.answer) {
      state.unclear = 0;
      return speak([seg('ack')]);
    }
    if (intent.name === 'unknown' || intent.name === 'yes') return unclear(said, turn);

    // Nothing may come before an emergency or "I feel unwell" instruction.
    if (state.unclear && !forHelp) ctx.prefix = [seg('heard.you_said', { text: said.replace(/[.?!]+$/, '') })];
    state.unclear = 0;
    state.task = null;
    state.paused = null;
    return answer(intent, turn, ctx);
  }
  async function allowCloud() {
    if (ports.cloudState().keyConfigured) return true;
    await speak([seg('cloud.no_key')]);
    return false;
  }

  Object.assign(hub, { MEDICINE_ASPECTS, deliver, finishMedicine, look });
  Object.assign(hub, createTurns(hub, respond));

  return {
    hear: hub.hear,
    allowCloud,
    say: (id) => (state.warning === state.turn ? Promise.resolve() : speak([seg(id)])),
    view: () => state.view,
    memorySize: () => state.memory.length, pathFrame: hub.pathFrame, pathEnd: hub.pathEnd,
  };
}
