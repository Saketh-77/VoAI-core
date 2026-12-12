# Proposal: question-queue

## Why
A question asked while the app is still thinking or speaking replaces the one before it, and the voice stops mid-sentence. The user loses the first answer. (VoAI-core#4)

## What Changes
- The current answer is finished, then waiting questions are answered in order, three at most.
- Emergency and unwell words, commands, and a new "stop" or "wait" still cut in at once.
- A "yes" or "okay" never cuts an answer.
- **Every app changes:** it stops silencing the voice when the user starts to speak. The core does the stopping. An app not yet changed keeps cutting off, but no longer loses the earlier question.
- Not included: where one question ends in the speech stream and telling speakers apart (voice-for-eyes#9), and the app changes themselves.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- `voice-interaction`: several questions in a row.
- `haptic-cues`: which speech stops a vibration.

## Impact
The core, its host contract and one new sentence in all 11 reply languages. `voice-for-eyes` ("Interruption") and `VoAI-iOS` ("Stops when the user speaks") each need their own change.
