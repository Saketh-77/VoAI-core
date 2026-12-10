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
| `capture` | `options` (`{ cloud: false }` asks for the on-device reader) | promise of `{ reading, quality, frontCamera?, copies? }` |
| `countTablets` | nothing. Set it to `null` if the app cannot count | promise of `{ count, empty, emptyKnown?, strips, why, approx?, problem? }`, from `countFrames` |
| `say` | `text, lang, onStart` (call `onStart` when sound begins) | promise of `'end'`, `'cancelled'` or `'unspoken'` |
| `stopSpeaking` | nothing | |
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

`src/testing.js` has a stand-in for all of these (`setup()`), for tests and for building screens without a camera or a server.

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
