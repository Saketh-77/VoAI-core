# Design: haptic-cues

## Context
The core has no haptic functions. It already decides most of what a cue would mark: `cueFor` (`src/guidance.js`) picks turn over, a direction, closer or farther; the count requests name `one_strip`; and `classify` knows an expired date. `View.cue` carries a cue id for the screen. Source of the patterns: the owner's haptics text of 9 December 2026, copied in `VoAI-iOS` (`openspec/changes/haptics/`).

## Design decisions

### D1. The vocabulary and its timing live in the core (Agreed)
`core: HAPTICS = {name: pattern} ; ports.haptic(name, options), ports.stopHaptics()`
Both phone apps then vibrate alike. How a pattern is played stays with each app.

### D2. A pattern is plain data (Agreed)
`pattern = { pulses: [{ ms, pauseMs, strength 0..1 }], everyMs?, forMs? }`
It crosses into Swift or Kotlin without translation, and each maps it to its own engine.

### D3. The core fires answer and instruction cues; the app fires sensor and microphone cues (Agreed)
`core: expired, caution, turn_over, move, distance, several, stuck, count ; app: listening_on, listening_off, tilted, centred, captured, working`
Tilt and centring change many times a second and the core has no sensor.

### D4. The core keeps cues apart from its own speech (Agreed)
`haptic(c); sleep(length(c) + gap); say(text) ; await say == 'end' -> sleep(150); haptic(c)`
The core already has `sleep`. The 120 ms before opening the microphone is the app's, since only the app opens it.

### D5. No cue before help (Agreed)
`urgent -> say(text) first`
An emergency instruction is never delayed for a vibration, even when the medicine is also expired.

## High-level architecture flow
```
answer or instruction --> core --> ports.haptic(cue) --> app --> phone motor
                             \--> ports.say(text)
sensors, microphone ----------------------------> app (same vocabulary)
```

## Low-level component design
- `src/haptics.js`: the vocabulary, `lengthOf(name, count)`, and `play(ports, name, count)`, which does nothing without `ports.haptic` and never throws.
- `src/assistant.js`: asks for cues around `say` for expired, caution and count; `stopHaptics` wherever speech is stopped.
- `src/task-flows.js`: asks for the guidance cue with each instruction and the stuck cue on giving up.
- `src/index.js`: exports the vocabulary, so the single-file build has it.
- `docs/host-ports.md`: the two optional functions.

## Data contracts
`ports.haptic(name: string, options?: { count: number }) -> void | Promise`
`ports.stopHaptics() -> void`

Durations and pauses in ms:

| Cue | Pattern | Fired by |
|---|---|---|
| `listening_on` | 35, rising | app |
| `listening_off` | 30, falling | app |
| `tilted` | 20, pause 60, 20; every 350 | app |
| `centred` | 20; every 150 for 1,000 | app |
| `captured` | 50, pause 60, 80 | app |
| `working` | 20, soft; every 600 | app |
| `move` | 25; every 600 | core |
| `distance` | 25; every 500 | core |
| `turn_over` | 60, pause 80, 60 | core |
| `several` | 40, pause 80, 40 | core |
| `caution` | 100, pause 100, 100 | core |
| `stuck` | 300 | core |
| `expired` | 90, pause 70, 90, pause 70, 120; full strength | core |
| `count` | 40 per pill, 250 apart, 1 to 10 | core |

The source gives no lengths for `several` and `caution`; those two are proposals. Strength is 1 for `expired`, 0.3 for `working` and 0.7 otherwise; rising and falling are two touching pulses of 0.4 and 1. These need tuning on real phones.

A sentence carries one cue. A request to move the strip carries the movement cue, even though it also says the date is not found; `caution` marks the answer that concludes it.

## Tool schemas
None.

## Agent flow
None. The model neither chooses nor sees cues.

## Open decisions
- None. `move` and `distance` play once, before their sentence, as the core cannot see the strip between readings.

## Risks
- Patterns this close in length may feel alike on some phones. They need trying with blind users.
- Waiting for a cue adds up to half a second before an expired warning.
