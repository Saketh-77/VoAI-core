# Design: question-queue

## Context
`hear()` (`src/assistant.js`) starts a new turn for every utterance and calls `ports.stopSpeaking()`, so the earlier turn goes stale and its answer is dropped. The web app (`web/js/app.js`, `onPartial`) and iOS (`AppModel.heard`) also stop the voice at the first partial word.

## Design decisions

### D1. Finish the answer, then take the next question (Agreed)
`busy ? questionsQueue.push(u) : run(u); on turn end: run(questionsQueue.shift())`
The owner chose this over cutting off and keeping the rest.

### D2. Three wait; the rest are refused aloud (Agreed)
`length == 3 -> drop newest, notice 'queue.full' once`
The first three asked are kept. The notice goes in front of the next answer, as the Hindi notice does, so nothing is cut.

### D3. What cuts in empties the queue (Agreed)
`cutsIn = urgent keywords | command (incl. new 'stop') -> questionsQueue = []; run(u)`
Someone who says "stop" or "back" no longer wants the old list. "wait" means the same as "stop"; there is no way to resume.

### D4. Yes, no and okay are never a reason to cut (Agreed)
`risk question being heard -> run(u) ; risk heard earlier or offer waiting -> hold ; otherwise drop`
A held reply runs before the queued questions, and only if the same question is still waiting.
This keeps the rule that a "yes" said before "Do you understand the risk?" is heard never confirms it. An "okay" said during an answer that ends in an offer accepts the offer when the sentence ends, as it does at once today.

### D5. Waiting for the strip is not busy (Agreed)
`during moveWait: run(u) as today`
"Okay" must still mean "read again". Questions already queued stay queued until the current one is answered or given up.

### D6. No offers while questions wait (Agreed)
The user has already said what they want next.

## High-level architecture flow
```
speech --> app (no stop of its own) --> hear(u)
   hear(u) --> cuts in? --yes--> empty queue, stop voice and cues, new turn
           \--> busy?    --yes--> questionsQueue (max 3)
                        \--no --> new turn
   turn ends --> next from questionsQueue
```

## Low-level component design
- `src/turns.js` (new, as `assistant.js` is near its 600 lines): `questionsQueue`; `hear()` decides between cutting in, queueing and running; a turn's end takes the next one. A repeat the core starts itself (the risk question) counts as busy. One `moveWait()` used by counting and `src/task-flows.js`.
- `src/assistant.js`: `respond()` answers one turn; the `stop` command leaves a working screen for the start screen and keeps an answer and an unanswered risk question.
- `src/intent.js`, `src/more-words.js`: the `stop` command, whole utterance only, in 11 languages.
- `src/offers.js`: no offer while the queue is not empty.
- `src/templates.js`, `src/reply-text/`: `queue.full`, English "I can hold only three questions. Please ask the others after these."
- `docs/host-ports.md`: apps do not stop speech on their own, and `say` always resolves.

## Data contracts
`questionsQueue: [{ text, sttLang, probability }]`, at most 3, in memory only. Emptied by anything that cuts in.
No port is added or removed.

## Tool schemas
None.

## Agent flow
A queued question goes to the model only when its turn starts, with the history of the answers before it.

## Open decisions
- None. A queued question does not go stale.

## Risks
- An emergency said without the keywords is recognised only by the model, so it waits in the queue.
- With the voice no longer stopping, the microphone may mix it with the user's words, and `isEcho` could drop a "stop". Needs trying on a phone.
- Nearby people's speech can be queued and answered until speakers are told apart.
- A `say` that never resolves would now hold the queue.
- An offer already joined to the sentence being spoken cannot be taken back when a question arrives.
- The `stop` words and the new sentence are not reviewed by native speakers.
