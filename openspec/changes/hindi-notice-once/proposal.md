# Proposal: hindi-notice-once

## Why
A user whose language cannot be voiced, such as Urdu, is told "I am answering in Hindi" again after every new strip. The spec says they are told once. (VoAI-core#2)

## What Changes
- The notice is said once in a session, however many strips are shown.
- "Start over" begins a new session, so the notice is said again after it.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- `language-support`: how often the Hindi stand-in notice is said.

## Impact
The core only. No change to what an app must supply.
