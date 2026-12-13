# Design: obstacle-alerts

## Context
Source: `source-2026-12-13.md` in this change, the owner's text of 13 December 2026. It ends mid-sentence at "Budget Device Fallback: If TFLite"; the apps' designs propose what that fallback does.

The owner's rules for this change (13 December 2026):
- **Add-only; existing flows are never impacted** (said three times, the last in capitals). Existing flows, sentences, cues, routing results, model calls and screens must not change. Every requirement here is ADDED; none is MODIFIED. Cut a tag (`pre-obstacle-alerts-<date>`) on main in all four repositories before any code, as for aim directions.
- **A screen of its own.** Path checking is a new view, kept apart from the medicine screens.
- **Voice first.** The path screen is reached, used and left by voice.

What exists today:
- `scene` intent: "What's around me?" and "in front of me" send one photo to the cloud for a description (`surroundings-description`). It stays as it is.
- The host already plays core cues through one scheduler that keeps the motor off the voice (apps' `haptics` D4: motor never with the speaker; the microphone may stay open). The apps now listen whenever they are on screen.
- The aim-directions change set the pattern: the phone does the many-times-a-second sensing, the core holds the words and the language.

Where each part lives (docs/where-to-work.md): camera, models, sensors, torch and drawing the screen are the apps' (VoAI-iOS, VoAI-Android `obstacle-alerts`). What is understood, decided and said is here. voice-for-eyes adds one route, `POST /api/path`, which asks Cloud Vision for objects (change `path-objects`). The model is not given a new action (D5).

## Design decisions

### D1. The phone measures, the core decides (Agreed)
`host: frame -> hazards[{track, label, kind, metres, plane, side, free, approaching}] -> assistant.pathFrame(...)`
`core: pathFrame -> tiers, timing, cue, sentence -> ports.haptic / speech`
Plain English: each phone turns a camera frame into a short list of hazards with distances. The core, shared by both phones, decides what to play and say. The tier rules then exist once and are tested once in Node, like the safety rules. The cost is one bridge call per processed frame (at most 15 a second). The apps' designs measure that call and set a budget for it.

### D2. A separate path screen is walking mode (Agreed)
`View.screen = 'path'; entering -> watchPath('walk_on'); leaving -> watchPath('walk_off')`
`View.path = { state, nearest: {name, metres, tier, side} | null, said }`, present only when `screen == 'path'`
Plain English: the owner asked for a view of its own. Being on the screen is being in walking mode, so there is no separate switch to forget. The medicine screens keep the camera to themselves, and leaving the path screen hands it back. The `path` key exists only on the path screen, so every other View is exactly as today. `SCREENS` gains `path`; `checkView` accepts the `path` key only on that screen. The path screen is not added to the medicine journey, so "back" on medicine screens is unchanged.

### D3. Voice on the path screen, checked before the usual routing (Agreed)
`if view.screen == 'path' && PATH_HERE.test(t): look | stop ; else route(t) as today`
Plain English: on the path screen, "Check again" also starts a look. It is caught only there, so on every other screen "check again" behaves as now. Global commands (language, settings, emergencies) run through the existing rules; whenever they change the screen, walking mode goes off. "Back", "start over" and "Stop walking mode" on the path screen go to the landing screen.

### D4. A fixed list of whole-sentence phrases, after emergencies, before the model (Agreed)
`hear(t): emergency rules (unchanged) ; if PATH_EXACT.has(clean(t)) -> path ; else everything as today (model, then route())`
Plain English: a path phrase is matched only as the whole sentence ("What's ahead?", not "what's ahead on this label"), from a fixed list per language. Anything else goes exactly where it goes today. `route()` is not touched. A test runs every phrase from the existing tests and fails if any matches the list. The only sentences that behave differently are the new commands themselves, which today get small talk or "say again". The cost: free wording such as "is there something in front of me while I walk" is not understood; see O4.

### D5. No new model action (Agreed)
`ACTIONS, ACTION_HELP, DECIDE_PROMPT: unchanged`
Plain English: a new tool in the model's list would change the prompt for every sentence, and the model could then route existing questions differently. Keeping the model as it is guarantees that no existing answer moves. "What's around me?" and "What's in front of me?" stay room descriptions. On the web, which has no `watchPath`, a path phrase gets "This phone can't check the path."; before this change it got small talk.

### D6. Tiers from the source, with two fixes (Agreed)
`danger: m < 3 (m < 4 for head/ground) ; near: 3 <= m < 10 ; mid: 10 <= m < 15 ; horizon: 15 <= m <= 20 ; ignore m > 20`
`counts if seen in >= 2 of last 3 frames ; farther tier after 1 s ; nearer tier at once`
Plain English: the source's ranges overlapped at 10 and 15 metres, so each boundary now belongs to one tier. A hazard seen in one frame only is camera noise and is ignored. Moving to a farther tier waits a second, so a hazard near a boundary does not flip back and forth.

### D7. Far distances are rounded, never exact (Agreed)
`say(m >= 10 ? 'about ' + 5*round(m/5) : max(1, floor(m)))`
Plain English: one camera cannot measure 18 metres to the metre. A one-degree tilt error moves 20 m to 16 or 28. "About 20 metres" is honest. Under 10 metres the whole number is rounded down, so the user hears the nearer value.

### D8. The motor gives closeness; the words give direction (Agreed)
`cues: path_clear 25ms@0.47 ; path_mid 30ms@0.51 every 1500 ; path_near 30ms@0.63 every 500 ; path_danger [90,70,90,70,120]@1.0 + 450 ms`
Plain English: strengths are the source's amplitudes divided by 255. A phone has one motor, so a "directional pulse" cannot point left or right. The rhythm says how near, and the sentence says which way ("step right"). The core sends each repeat itself (once per period, on the frames it receives), so the apps need no new repeat logic.

### D9. A danger alert waits for the current sentence (Proposed, see O1)
`if speaking: after current sentence -> path_danger, 450 ms, stop sentence -> then queued questions`
Plain English: an answer already being spoken is not cut off. The stop alert comes straight after that sentence, ahead of any waiting question, which is then answered unchanged. Path frames come only while the path screen is shown, and medicine questions leave it, so an expired warning and a stop alert can never meet. Path sentences other than stop alerts are dropped rather than queued: a distance said late is wrong.

### D10. Never "clear" (Agreed, from the scene-safety discussion of 7 December)
`look with no hazard -> path_clear + 'path.nothing' ; walk with no hazard -> path_clear only`
Plain English: a blind user may act on "the path is clear". A wrong "clear" is the worst failure, so no sentence says it in any language, and a test checks for those words. The source keeps the walking case silent so the ears stay on traffic. A look the user asked for gets a sentence, because silence would sound like no answer.

### D11. Stop sentences say what is known (Agreed)
`object -> 'Stop! {name}.' ; overhang -> 'Stop! Something at head height.' ; drop -> 'Stop! Steps down.' ; approaching -> 'Stop! Vehicle approaching.'`
Plain English: the source's "Stop! Low board" names something the camera cannot know. A hazard found from depth alone has no name, so the sentence says where it is.

### D12. Cloud Vision first, phone models later, one contract (Agreed)
`frame.source = 'cloud' | 'device' ; cloud: counts at once, no approaching, names from Cloud Vision ; device: 2-of-3 debounce`
Plain English: the owner chose to start with Google Cloud Vision. A cloud check is one photo, about 1 to 1.5 seconds apart, so "seen in two of three frames" would never let a hazard through, and Cloud Vision does not flicker the way a fast detector on the phone does. Each cloud result therefore counts at once. Approaching vehicles need fast frames, so they come with the phone models. Everything else (tiers, sentences, never "clear") is the same for both.

### D13. Cues keep their rhythm between frames (Agreed)
`on frame: (re)start ports.timer(period, replay cue) ; stop on newer frame, tier change, speech, or lastFrame + 2 s`
Plain English: with cloud checks 1.5 seconds apart, a pulse sent only on frames would be far too sparse to feel like "near". The core replays the tier's cue on its own timer until the next result. It stops 2 seconds after the last one, so a stale hazard does not keep buzzing.

## High-level architecture flow
```
user voice ──> core: emergency rules ──> PATH_EXACT ──> View 'path' + ports.watchPath(walk_on | look)
                       (no match: model and route() exactly as today)
                                                         │
phone (iOS / Android) ── camera + depth + detector ──────┘
   │   per frame (<= 15/s)
   └──> assistant.pathFrame({ t, why, hazards, limits }) ──> core obstacles.js
            tiers, debounce, rate limits, crowded, never-clear
                 │                         │
           ports.haptic(path_*)      speech queue (existing say path)
                 │                         │
           app CueScheduler (motor never with speaker, existing D4)
   window ends ──> assistant.pathEnd({ why, reason }) ──> nothing / reason sentence
```

## Low-level component design
- `src/obstacles.js` (new): `createPathWatch({ now })` with `frame(input) -> actions[]` and `end(input) -> actions[]`. Pure apart from `now`; actions are `{ cue }`, `{ say, vars, urgent }` and `{ view }`. Keeps tracks seen in the last 3 frames, the current tier per track, the last sentence time per tier, the last stop alert per track (time, metres), and the crowded window (distinct tracks reaching mid or near in 15 s). The crowded sentence may come again after 30 s.
- `src/assistant.js` (additions): `pathFrame(input)` and `pathEnd(input)` call the watch and carry out its actions through the existing `play()` and speech queue; frames are ignored off the path screen. An urgent stop alert is placed ahead of queued questions. One added check after the emergency rules: `PATH_EXACT`, and on the path screen `PATH_HERE`. Screen changes off `path` call `watchPath('walk_off')`.
- `src/path-phrases.js` (new): whole sentences mapped to look, walk_on or walk_off, and "check again" on the path screen only. The sentences are reply text (`pathphrase.*`, `|` between them): English and romanised forms load with the core, and each language's own script loads with that language. `src/intent.js` and `src/agent.js` are not changed.
- `src/path-session.js` (new) recognises path sentences and answers those that need no camera. `src/path-live.js` (new), with `obstacles.js`, is loaded on the first look, so a host without `watchPath` (the web app) never loads it and its first-load size budget holds.
- `src/haptics.js` (addition): the four cues; `BEFORE_SPEECH_MS.path_danger = 450`.
- `src/contract.js` (addition): screen `path`, View key `path`.
- `src/templates.js`, `src/reply-text/*.js` (additions): sentences below and hazard names.
- `docs/host-ports.md` (addition): `watchPath`, `pathFrame`, `pathEnd`, and the new cues in the "fired by the core" row.

## Data contracts
```js
// core -> host (optional). Absent or returning false: "this phone can't check the path".
ports.watchPath(mode)            // mode: 'walk_on' | 'walk_off' | 'look'; returns boolean or promise of boolean

// host -> core, once per processed frame while the camera watches
assistant.pathFrame({
  t: 123456,                       // ports.now() clock, ms
  why: 'look' | 'walk',            // what opened this watch window
  hazards: [{
    track: 7,                      // same number for the same hazard across frames
    label: 'chair' | null,         // detector class name, lower case; null when found from depth alone
    kind: 'object' | 'drop' | 'overhang',
    metres: 6.4,                   // 0 < metres <= 20; the host does not send hazards beyond 20
    plane: 'head' | 'body' | 'ground',
    side: 'left' | 'centre' | 'right',
    free: 'left' | 'right' | null, // side the user can step to; null when blocked
    approaching: false,            // vehicle growing faster than the host's rule; always false for cloud frames
  }],
  source: 'cloud' | 'device',      // what found the hazards (D12)
  limits: { dark: true, maxMetres: 10 },  // optional; each said once per window
});

// host -> core when a window ends or cannot start
assistant.pathEnd({ why: 'look' | 'walk',
  reason: 'done' | 'pose' | 'pocket' | 'hot' | 'battery' | 'no_model' | 'camera_busy' | 'stopped'
        | 'offline' | 'cloud_off' | 'key_not_set' | 'down' | 'slow_network' | 'rate_limited' });

// View on the path screen only; other screens have no path key
view.path = { state: 'watching' | 'resting' | 'hold' | 'paused',
              nearest: { name: 'Chair', metres: 6, tier: 'near', side: 'left' } | null,
              said: 'Chair 6 metres, step right.' | null };
```
Hazard names the core knows, compared in lower case (the rest are "something"):
- From the phone detector (COCO): person, bicycle, car, motorcycle, bus, truck, dog, cow, chair, bench, fire hydrant, stop sign, parking meter, potted plant, suitcase.
- From Cloud Vision (Open Images names): person, man, woman, boy, girl (all said as "person"), chair, table, desk, bench, couch, door, stairs, box, bicycle, motorcycle, car, bus, truck, van, taxi, wheelchair, dog, cat, cattle, tree, street light, traffic light, traffic sign, waste container, flowerpot, houseplant.
- Generic names (`furniture`, `vehicle`, `land vehicle`, `wheel`, `tire`) are left to the host to drop when a more specific box covers them; on their own they are "something".

Sentences (English; every reply language gets its own):
| Id | English |
|---|---|
| `path.walk_on` | Walking mode is on. I'll check the path when you stop, or when you ask what's ahead. |
| `path.walk_off` | Walking mode is off. |
| `path.horizon` | Path blocked about {n} metres ahead. |
| `path.mid` | {name} about {n} metres ahead. |
| `path.near_side` | {name} {n} metres, step {side}. |
| `path.near_blocked` | {name} {n} metres, path blocked. |
| `path.stop` | Stop! {name}. |
| `path.stop_head` | Stop! Something at head height. |
| `path.stop_drop` | Stop! Steps down. |
| `path.stop_vehicle` | Stop! Vehicle approaching. |
| `path.crowded` | Crowded path ahead, walk slowly with your cane. |
| `path.nothing` | I don't see anything ahead. Keep using your cane. |
| `path.hold` | Hold the phone at chest level, facing forward. |
| `path.dark` | It's dark, so I can only see a few metres. Keep using your cane. |
| `path.slow` | This phone is slow, so I can only warn up to 10 metres. |
| `path.hot` | The phone is too hot. Path checks are paused. |
| `path.battery` | Battery is low, so I check the path only when you ask. |
| `path.no_model` | Path checks aren't installed on this phone. |
| `path.camera_busy` | The camera is reading a medicine. Ask again when it's done. |
| `path.unavailable` | This phone can't check the path. |
| `path.offline` | I need the internet to check the path. |
| `path.cloud_off` | Checking the path uses cloud help. Turn it on in settings to use it. |
| `path.key_not_set` | Path checks are not set up on the server. |
| `path.down` | The path check service isn't working right now. Keep using your cane. |
| `path.slow_network` | The connection is too slow to check the path. Keep using your cane. |
| `path.rate_limited` | Too many path checks just now. Try again in a minute. |

## Tool schemas
None. The model's actions are unchanged (D5).

## Agent flow
```
utterance
  ├─ emergency rules (unchanged, first)
  ├─ PATH_EXACT whole-sentence match, or PATH_HERE on the path screen ──> look / walk_on / walk_off  (no model call)
  └─ anything else ──> model, then route(), exactly as today
```

## Open decisions
Built with the defaults below on the owner's go-ahead (2026-12-13): no cut-in (O1), no destination wake-ups (O2), the proposed fallback (O3), fixed phrases only (O4).

- **O1. Should a stop alert cut off an answer being spoken on the path screen?** Add-only says no (D9), so in the worst case it comes one sentence late, at most about 5 seconds. Cutting in would be safer for the walker, but it changes how the existing speech queue behaves, so it is left out unless the owner asks for it.
- **O2. Waking near a destination or crossing (source FR-1.1, FR-1.2).** No route or destination exists in the product, maps need a network, and phone GPS is off by 5 to 15 metres in cities, which is too coarse for a 10-metre crossing zone. Proposed: leave out, and propose them with a navigation feature.
- **O3. The truncated budget-device fallback.** The apps propose: depth on every other frame, then detector only with warnings up to 10 metres (`limits.maxMetres`), then off with `no_model`. The owner's own text is needed.
- **O4. Free wording.** Only the fixed phrases start a check (D4). Letting the model understand free wording needs a new model action, which changes the model's prompt for every sentence. If wanted, it is a separate change in voice-for-eyes and here, tested against the existing phrases first. "What's in front of me?" could start a look on the path screen only (D3) without touching other screens.

## Risks
- Translations of the new sentences are not reviewed by native speakers.
- Only fixed phrases are understood (D4, O4); a user who words it differently gets today's reply.
- One bridge call per frame. Android reaches the core through a WebView (`evaluateJavascript`), so a slow call delays the alert; the apps measure it.
- D9 can delay a stop alert by up to one sentence (O1).
- Cloud checks arrive about 1 to 1.5 seconds after the photo. A user walking at 1.4 m/s is that much closer when warned, so the stop alert for cloud checks is best used standing still ("What's ahead?").
- Hazard names come from a general-purpose detector. Poles, potholes, autos and handcarts have no class, so many hazards will be "something".
