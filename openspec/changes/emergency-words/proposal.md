# Proposal: emergency-words

## Why
In the stress test of 2026-12-12, "Grandpa is not breathing" and "call an ambulance" were not recognised without the conversation model. With questions now queued, such a sentence could also wait its turn.

## What changes
- More plain ways of saying that someone needs help now, in English, Hindi, Hinglish, Telugu and Kannada.

## Capabilities
### Modified capabilities
- `safety-rules`

## Impact
- `src/intent.js`: the emergency phrases.
