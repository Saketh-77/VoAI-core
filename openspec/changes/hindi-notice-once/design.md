# Design: hindi-notice-once

## Context
`createAssistant` (`src/assistant.js`) defines the key `told` twice in `state`: once for spoken languages already given the notice, once for what has been said about the strip (`all`, `expiry`, `count`). The second wins, so one set does both jobs. `newStrip()` (`src/label-session.js`) empties it for the strip, which also forgets the notice. Reproduced on 2026-12-12: an Urdu speaker hears the notice again after a strip switch.

## Design decisions

### D1. Two names for two things (Proposed)
`state.toldFallback: Set<language>   state.told: Set<topic>`
Each set has one job. Rejected: keeping one set and having `newStrip()` delete only the three topics, which leaves two meanings in one place.

### D2. The notice lasts for the session (Proposed)
`newStrip: told = {}   start over: told = {}, toldFallback = {}`
A new strip is the same person listening. "Start over" may be a new person.

## High-level architecture flow
```
spoken language --> follow() --> not voiced and not in toldFallback? --> notice in front of the answer
```

## Low-level component design
- `src/assistant.js`: `state` gets `toldFallback`; `follow()` uses it; the `start_over` command empties it.
- `src/label-session.js`: `newStrip()` is unchanged and now clears strip topics only.

## Data contracts
`state.toldFallback: Set<string>` of language codes, in memory only.

## Tool schemas
None.

## Agent flow
None.

## Open decisions
None.

## Risks
None known. The two sets never held the same values.
