# Proposal: speaker-queues

## Why
The question queue treats every voice as one person. When two people ask, their questions mix, one person's "yes" answers the other's risk question, and an urgent question waits behind small talk. (VoAI-core#14)

## What changes
- Each person has their own queue, three questions at most.
- Medicine, expiry and pill-count questions go first, whoever asked. Then the queue being worked through is finished, then the next person's.
- A "yes" or "okay" from a different voice does not answer a question put to someone else.
- **Apps:** they may say who spoke. An app that does not is treated as one person, and gets the new order too.
- Not included: telling voices apart (the backend, voice-for-eyes `speaker-labels`) and the app changes that pass it on.

## Capabilities
### New capabilities
None.
### Modified capabilities
- `voice-interaction`: a queue per person, the order of answers, and whose reply counts.

## Impact
The core and its host contract.
