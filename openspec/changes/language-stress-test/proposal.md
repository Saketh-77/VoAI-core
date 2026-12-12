# Proposal: language-stress-test

## Why
Nothing checks that a user gets the same warning and the same facts whichever language they ask in, or that switching language and strip together leaves nothing behind. (VoAI-core#12)

## What Changes
- A repeatable test asks the same things in several languages and compares what the user is given.
- Not included: recorded audio through the real speech path (voice-for-eyes#10), and review of the wording by native speakers.

Needs `hindi-notice-once` first.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- `language-support`: facts and safety do not depend on the language.

## Impact
Tests only. A failure the test finds is fixed in its own change. No change to what an app must supply.
