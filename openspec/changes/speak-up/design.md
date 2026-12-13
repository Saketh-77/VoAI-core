# Design: speak-up

## Context
Hosts already speak a named line with `say(id)`. The words belong to the core.

## Design decisions

### D1. Two named lines, spoken when the host asks (Agreed)
`say('app.ready') ; say('aim.hint')`
The host knows when it opened and when aiming has found nothing; the core knows the words and the language.

## High-level architecture flow
```
host opens -> say app.ready
aiming, nothing found -> say aim.hint
```

## Low-level component design
- `templates.js` and `reply-text/*.js`: the two lines in every reply language.

## Data contracts
`say(id)`, unchanged.

## Tool schemas
None.

## Agent flow
None.

## Open decisions
None.

## Risks
- The translations have not been checked by a native speaker.
