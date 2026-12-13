# What a host app supplies

`createAssistant(ports, { lang })` runs the product logic. It reaches the device and the server only through `ports`.

```js
const assistant = createAssistant(ports, { lang: 'en' });
await assistant.hear({ text, sttLang: 'en-IN', probability: 1 }); // one thing the user said
assistant.say('settings.sample');   // speak a fixed sentence
await assistant.allowCloud();       // the user switched cloud help on
assistant.view();                   // the current View
```

## Functions

| Name | Called with | Returns |
|---|---|---|
| `capture` | `options` (`{ cloud: false }` asks for the on-device reader; any options mean a further look, with no aim guidance) | promise of `{ reading, quality, frontCamera?, copies? }` |
| `countTablets` | nothing. Set it to `null` if the app cannot count | promise of `{ count, empty, emptyKnown?, strips, why, approx?, problem? }`, from `countFrames` |
| `say` | `text, lang, onStart` (call `onStart` when sound begins) | promise of `'end'`, `'cancelled'` or `'unspoken'` |
| `stopSpeaking` | nothing | |
| `haptic` | a cue name, and `{ count }` for `count` (optional) | nothing, or a promise the core does not wait for |
| `stopHaptics` | nothing (optional) | |
| `setSpeechLanguage` | a language code such as `te` (optional) | |
| `agent` | `null`, or `{ decide, word, label? }`, each taking the request of `POST /api/agent` without `mode` | promise of the reply, or `null` |
| `cloud` | `{ task, lang, text, image, history }`; when `image` is true the host adds a photo | promise of `{ text }` or `{ error }` |
| `cloudState` | nothing | `{ enabled, keyConfigured, online }` |
| `dial` | a phone number | `true` if a call was started |
| `panel` | `'show_camera'` or `'back_to_answer'` (optional) | |
| `now` | nothing | milliseconds, rising |
| `sleep` | `ms` | promise |
| `timer` | `ms, fn` | a function that cancels it |
| `today` | nothing | `{ year, month, day }` (`todayFrom(new Date())`) |
| `onView` | the View to show | |
| `log` | a log entry | |
| `using` | the name of the service-backed step being used, for `createKeyBanner` | |
| `watchPath` | `'look'`, `'walk_on'` or `'walk_off'` (optional; leave it out on a phone that cannot check the path) | `true` once the path camera has started, or a promise of it; `false` if it cannot |

`src/testing.js` has a stand-in for all of these (`setup()`), for tests and for building screens without a camera or a server.

## Speech and waiting questions

- Pass each finished utterance to `hear()`. Do not stop speech when the user starts to talk: the core finishes the answer and takes the next question from its queue, and calls `stopSpeaking` only when something cuts in (an emergency, a command, "stop"). While an expired warning is being spoken only an emergency does; the rest runs when it ends.
- `say` must always finish, with `'end'`, `'cancelled'` or `'unspoken'`. While it has not, later questions wait.

- `hear()` also takes an optional `speaker`: any short string, the same for the same voice. Each person then has a queue of three, and a "yes" from another voice does not answer what one person was asked. Without it everyone is one person.

## Vibration cues

Leave `haptic` out on a device that cannot vibrate: words and screens are the same.

`patternOf(name, count)` gives `{ pulses: [{ ms, pauseMs, strength }], everyMs?, forMs? }`; `strength` is 0 to 1.

| Fired by | Cues |
|---|---|
| the core, through `haptic` | `expired`, `caution`, `turn_over`, `move`, `distance`, `several`, `stuck`, `count`, `path_clear`, `path_mid`, `path_near`, `path_danger` |
| the app, from its sensors and microphone | `listening_on`, `listening_off`, `tilted`, `centred`, `captured`, `working` |

- Play a cue from the core once. `everyMs` and `forMs` are for the cues the app keeps going itself.
- The core waits for the pattern to end before it speaks. The silence before opening the microphone is the app's.
- Do not let the motor and the speaker run together for the app's own cues.

## Path screen (obstacle-alerts)

Said whole, "what's ahead?" or "walking mode" opens the path screen (`view.screen === 'path'`) and calls `watchPath('look')` or `watchPath('walk_on')`. Leaving the screen, by voice or by any other answer, calls `watchPath('walk_off')`: stop the path camera then. A button on the path screen sends the same words through `hear()` ("what's ahead", "stop walking mode").

- While the path camera runs, pass each result to `assistant.pathFrame({ t, why, hazards, source, limits })`. `hazards` is `[{ track, label, kind, metres, plane, side, free, approaching }]`, each within 20 metres: see the change's design for the fields. A Cloud Vision result is `source: 'cloud'` and counts at once; the phone's own detector is `'device'` and needs the same hazard in two of three frames.
- When a check ends or cannot start, call `assistant.pathEnd({ why, reason })`. `reason` is `'done'`, or what stopped it: `'pose'`, `'pocket'`, `'hot'`, `'battery'`, `'no_model'`, `'camera_busy'`, `'offline'`, `'cloud_off'`, `'key_not_set'`, `'down'`, `'slow_network'`, `'rate_limited'`, `'stopped'`.
- The core plays `path_mid` and `path_near` again every `everyMs` on `timer` until a newer result, and stops 2 seconds after the last one. A tick that falls while speech is playing is skipped.
- Frames off the path screen are ignored. No path sentence says the way is clear or safe.

## Data

**View** (what the screen shows): see the typedef in `src/contract.js`. Screens render only what is in it.

**Reading** (one look at a label): `emptyReading()` gives the shape; the host adds `lines` and `frame: { width, height }`.

**Quality**: `{ sharpness, contrast, brightness, motion }`.

**Text line**, from any reader: `{ text, score, box: { x, y, w, h }, size? }` in camera-frame pixels.

## Combining camera frames

The pixel work (capture, cleanup, OCR, rotation, JPEG) is the host's. The decisions are the core's:

| Function | Use |
|---|---|
| `readCloud(frames, used, post, encode, cleaned?)` | two pictures read by the server; a field counts only when both agree |
| `readOriented(copies, read)` | on-device reading, trying quarter turns for what is missing |
| `readWith(readers, chosen)` | the chosen reader, else the device reader |
| `countFrames(frames, used, post)` | pill count by agreement between frames |
| `unrotate(point, turn, width, height)` | a point in a turned copy, back in the upright frame |

## Engine

Needs ES2022 and `Intl` (`DateTimeFormat`, `RelativeTimeFormat`, `ListFormat`). No DOM, network or timers. `console` is used only to report an error.
