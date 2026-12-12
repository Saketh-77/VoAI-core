# Design: longer warning buzz

## Context
The owner asked on 12 December 2026 for three to four buzzes on a warning. Before: expired 3 pulses, caution 2.

## Design decisions

### D1. Count the pulses, keep their lengths (Agreed)
`caution: 3 x 100 ms, 100 ms apart ; expired: 90, 90, 90, 120 ms, 70 ms apart, full strength`
Expired stays the stronger and longer of the two, so they are told apart by feel.

## High-level architecture flow
```
answer -> core: haptic(caution | expired) -> app motor -> silence -> spoken warning
```

## Low-level component design
- `src/haptics.js`: the two patterns. The wait before speech follows the pattern length.

## Data contracts
These replace the two rows of the `haptic-cues` table:

| Cue | Pattern (ms) |
|---|---|
| `caution` | 100, pause 100, 100, pause 100, 100 |
| `expired` | 90, pause 70, 90, pause 70, 90, pause 70, 120; full strength |

## Tool schemas
None.

## Agent flow
None.

## Open decisions
None.

## Risks
- The expired warning starts 160 ms later.
