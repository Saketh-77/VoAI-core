# Design: emergency-words

## Context
In the stress test of 2026-12-12, "Grandpa is not breathing" and "call an ambulance" were not recognised without the conversation model. With questions now queued, such a sentence could also wait its turn.

## Design decisions

### D1. Keyword phrases, checked before anything is queued (Proposed)
`if EMERGENCY.test(sentence) -> cut in, give the 108 instruction`

## High-level architecture flow
```
sentence --> intent.js (keyword rules) --> assistant.js
```

## Low-level component design
- `src/intent.js`: the emergency phrases.

## Data contracts
No change.

## Tool schemas
None.

## Agent flow
None.

## Open decisions
- The words need review by native speakers.

## Risks
- A television or a question about a warning that uses these words gives the 108 instruction. A phrase not on the list still depends on the model and waits its turn.
