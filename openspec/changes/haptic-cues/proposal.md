# Proposal: haptic-cues

## Why
A blind user cannot see that the medicine has expired, which way to move the strip or how many pills are left. Distinct vibrations say so alongside the voice. iOS and Android must vibrate the same way for the same thing, so the cues belong in the core.

## What changes
- The core defines one vocabulary of cues, each with its pattern.
- It asks the app to play the cues that follow from an answer or a camera instruction, and keeps them clear of the voice.
- A host may now supply two more functions, `haptic` and `stopHaptics`. Both are optional: no app has to change, and the web app does not vibrate.

Not included: playing a pattern on a device, cues that follow live sensor readings (tilt, centring) or the microphone, which each app fires from the same vocabulary, and anything in the app repositories.

## Capabilities
### New capabilities
- `haptic-cues`: the vibration vocabulary, when the core asks for a cue and how cues keep clear of speech.
### Modified capabilities
None.

## Impact
The core, its host contract and the single-file build. Used by `VoAI-iOS` first, then Android.
