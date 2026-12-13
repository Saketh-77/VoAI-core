# Design: path-hazards

## Context
The path screen (change `obstacle-alerts`) speaks what stands in the way. Owner, 13 December 2026: finish the sentence and look at the live state; detect at least walls, stairs, potholes, water pots, bags and boxes; say stairs and walls out loud and clearly.

## Design decisions

### D1. A sentence is finished (Agreed)
```
busy = stop sentence in the air ? 'stop' : (path sentence or answer in the air) ? 'line' : null
busy == 'stop' -> say nothing ;  busy == 'line' -> say stops only ;  unsaid -> not marked as said
```
Plain English: nothing is queued. While a sentence is spoken the camera keeps looking, and the first frame after it decides what to say, so it is never old news. A "Stop!" still cuts a routine line, because a danger cannot wait two seconds. Nothing cuts a stop.

### D2. The same stop words are not repeated at once (Agreed)
```
same stop words within 4 s and hazard not 0.5 m nearer than when said -> not again
```
Plain English: a detector often loses a thing for a moment and finds it as "new". Without this the person hears "Stop! Wall." over and over.

### D3. New names (Agreed)
`wall -> Wall ; pothole -> Pothole ; pot, water pot, vase -> Pot ; bag, backpack, handbag -> Bag ; cardboard -> Box ; stairs, box as before`
Plain English: the names a walker would use. Distances and tiers are as before; the app marks stairs and potholes as ground hazards, which are stops under 4 metres.

### D4. English hazard names load with the path engine (Agreed)
`pathname.* (English) : templates.js -> path-names.js, merged in when path-live loads`
Plain English: the web app's first load has almost no room left, and it never speaks a hazard name.

## High-level architecture flow
```
phone ── pathFrame ──> path-live (busy?) ──> obstacles (what to say now) ──> ports.say
```

## Low-level component design
- `path-live.js`: counts routine and stop sentences in the air, and passes `busy` into each frame.
- `obstacles.js`: emits no sentence it may not speak, and marks nothing for it; new names; D2.
- `path-names.js`: English `pathname.*`.

## Data contracts
`pathFrame` is unchanged. `label` may also be `wall`, `pothole`, `pot`, `bag`.

## Tool schemas
None.

## Agent flow
None.

## Open decisions
None.

## Risks
A line about something nearer waits for the current sentence, at most about 3 seconds, unless it is a stop.
