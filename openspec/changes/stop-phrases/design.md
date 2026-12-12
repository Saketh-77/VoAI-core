# Design: stop-phrases

## Context
In the stress test of 2026-12-12, "please stop" and "be quiet" did not stop the voice. Since answers are no longer cut off by talking, the stop words matter more.

## Design decisions

### D1. Exact phrases, as for the other commands (Proposed)
`please stop | stop please | ok stop | okay stop | stop talking | be quiet | quiet`

## High-level architecture flow
```
sentence --> intent.js (keyword rules) --> assistant.js
```

## Low-level component design
- `src/intent.js`: the stop command's phrases.
- `src/echo.js`: a stop word alone is never echo.

## Data contracts
No change.

## Tool schemas
None.

## Agent flow
None.

## Open decisions
- The words need review by native speakers.

## Risks
- Someone saying "quiet" to a child stops the voice and drops the waiting questions.
