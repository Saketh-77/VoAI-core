# Design: aim-directions

## Context
Hosts already speak a named line with `say(id)`, and the core already has directions for after a photo fails (`blur.move`, `blur.closer`). Those are long sentences for after the fact.

## Design decisions

### D1. Short named lines, chosen by the host (Agreed)
`say('aim.left' | 'aim.right' | 'aim.up' | 'aim.down' | 'aim.closer' | 'aim.back' | 'aim.steady')`
The host sees the camera window many times a second; the core knows the words and the language. Directions are for the medicine, as `guidance.js` gives them.

## High-level architecture flow
```
host aiming: text box vs window -> direction changed -> say aim.<direction>
                                -> centred after a direction -> say aim.steady
```

## Low-level component design
- `templates.js` and `reply-text/*.js`: seven lines in every reply language.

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
