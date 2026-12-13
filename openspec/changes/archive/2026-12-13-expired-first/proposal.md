# Proposal: expired-first

## Why
The user's rule, 2026-12-12: an expired warning always takes precedence. A stress test found "yes" to an offer and a remembered pill count answering about a swapped, expired strip with no warning; "what else is written" did the same, and "You said ..." or a waiting notice could be spoken first.

## What changes
- One look before any answer about the strip in hand that used to come from memory alone.
- Nothing is spoken ahead of the expired warning except a call for help.
- Only an emergency cuts the warning off.

This replaces the earlier rule that such answers come "without reading the camera". Six tests that asserted it now assert one look.

## Capabilities
### Modified capabilities
- `safety-rules`
- `session-memory`
- `medicine-label-reading`
- `vision-model-pill-count`

## Impact
`src/assistant.js`, `src/task-flows.js`. One more label read for each such answer.
