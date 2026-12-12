# Design: help-comes-first

## Context
In the stress test of 2026-12-12: "yes chest pain" after the risk question got only "Okay."; wording that arrived late was spoken over an emergency; and a dialer that failed left the 108 instruction unspoken.

## Design decisions

### D1. Urgency is decided before any yes (Proposed)
`if emergency|unwell -> help ; else if open question and yes -> confirm`

### D2. A late reply belongs to no one (Proposed)
`turn = now ; wording = await model ; if turn != now -> drop`

## High-level architecture flow
```
sentence --> urgent? --> help
                \--> open question / offer --> answer
```

## Low-level component design
- `src/assistant.js`: the risk and offer checks skip urgent sentences; the dialer call is guarded.
- `src/agent-client.js`: `speak` and `prompt` drop wording for an old turn.

## Data contracts
No change.

## Tool schemas
None.

## Agent flow
No change to what the model is asked.

## Open decisions
None.

## Risks
- "Yes, I feel a bit dizzy" now gives the unwell instruction and leaves the risk question open.
