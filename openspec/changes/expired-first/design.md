# Design: expired-first

## Context
The user's rule, 2026-12-12: an expired warning always takes precedence. A stress test found "yes" to an offer and a remembered pill count answering about a swapped, expired strip with no warning; "what else is written" did the same, and "You said ..." or a waiting notice could be spoken first.
The warning is worked out from the label attached to an answer, so an answer made from a remembered label carries the earlier strip's expiry.

## Design decisions

### D1. The warning outranks saving a look (Agreed: the user's rule)
`label remembered -> look once -> answer`
Every other medicine question already did this.

### D2. Order of speech (Proposed)
`help instruction, then expired warning, then everything else`

## High-level architecture flow
```
question --> one look --> remembered or new label --> safety rules --> warning first --> speech
```

## Low-level component design
- `src/assistant.js`: the offer and count paths look first; "You said" and waiting notices follow the warning.
- `src/task-flows.js`: reading the rest of the print looks first.

## Data contracts
No change.

## Tool schemas
None.

## Agent flow
None.

## Open decisions
- Whether "stop" or "back" should be unable to cut off an expired warning while it is being spoken. Today they can.

## Risks
- A label read costs time and, with cloud reading, money.
- A swapped strip showing only its pocket side cannot be told apart by the look.
