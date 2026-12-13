# Design: speaker-queues

## Context
`src/turns.js` holds one list, `questionsQueue`, of three at most, and takes from its front. `hear()` receives text and language only.

## Design decisions

### D1. The app says who spoke (Proposed)
`hear({ text, sttLang, probability, speaker? })`
The core has no audio. `speaker` is any short string, the same for the same voice. No tag means the person being served.

### D2. One list, read as several queues (Proposed)
`list = [{ utterance, speaker }] in heard order ; queue(p) = list.filter(speaker == p) ; current = pointer`
A person's queue is their entries in the list, so there is nothing to keep in step. Rejected: a map of lists, which also needs the heard order kept separately for priority.

### D3. Priority first, then the current person (Agreed: priority across everyone)
`next = first priority entry ?? first entry of current ?? list[0]` ; `current` moves only in the last two cases
So after a jump to someone else's pill question, the app returns to the queue it was working through. Priority questions keep their heard order among themselves.

### D4. Priority is decided by the keyword rules (Proposed)
`priority = route(text).name in { identify, dose, safety }`
That is what the medicine is, expiry, pill count, dose and safety. It must be known before the model is asked.

### D5. No limit on waiting questions (Agreed)
`queue(speaker).push(question)` — no limit since 2026-12-13, when the owner asked for none to be turned away

### D6. A reply from another voice is ignored (Proposed)
`reply.speaker && asked.speaker && reply.speaker != asked.speaker -> drop`
Short replies often carry no tag; those count, as they do now.

## High-level architecture flow
```
backend (voice -> tag) --> app --> hear({text, speaker}) --> turns.js --> list --> next() --> answer
```

## Low-level component design
- `src/turns.js`: entries carry the speaker; `current` pointer; `next()` picks by D3; the limit counts one person's entries; the risk question and offer remember whom they asked.
- `docs/host-ports.md`: the optional `speaker`.

## Data contracts
`hear()` gains `speaker?: string`. `list: [{ utterance, speaker }]`, with no limit, in memory only.

## Tool schemas
None.

## Agent flow
Unchanged. The model is not told who spoke.

## Open decisions
- None.

## Risks
- A question the keyword rules do not recognise, common in the newer languages, gets no priority.
- A steady stream of priority questions from one person keeps another waiting.
- With no limit, talk in a crowded room that is heard as questions is all answered in turn.
- A short "yes" usually has no tag, so another person's "yes" can still be taken as the answer.
- The spoken answer does not say whose question it is.
