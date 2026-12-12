# Proposal: help-comes-first

## Why
In the stress test of 2026-12-12: "yes chest pain" after the risk question got only "Okay."; wording that arrived late was spoken over an emergency; and a dialer that failed left the 108 instruction unspoken.

## What changes
- Nothing that asks for help is taken as a yes.
- Wording that arrives after the user has moved on is dropped.
- A failing dialer does not stop the instruction.

## Capabilities
### Modified capabilities
- `safety-rules`

## Impact
`src/assistant.js`, `src/agent-client.js`, `src/turns.js`.
