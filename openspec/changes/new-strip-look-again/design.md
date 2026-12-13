# Design: new-strip-look-again

## Context
`capture` merges each look into the remembered label, so an empty look reads as the remembered strip.

## Design decisions

### D1. Judge a look by what it alone read (Agreed)
`seen = this look ; identified = seen.name || seen.expiry ; else print in view -> look up to 2 more times`
Only what this look read can say which strip is there. The second of the further looks guides the aim.

### D2. Say when the answer is from earlier (Agreed)
`!identified -> prefix shelf.about(name)`
The sentence already exists in every reply language. A blind user cannot see that the old strip is being described.

### D3. No aim guidance for a look at a known strip (Agreed)
`capture({ cloud: true })`
Guidance took up to 10 seconds before a follow-up was answered. Hosts already skip it when options are given.

## High-level architecture flow
```
medicine question -> glance -> same strip -> answer
                          -> other strip -> "This is a different strip." + answer
                          -> cannot tell -> "This is about X, which you showed earlier." + answer
```

## Low-level component design
- `label-session.js`: `glance(turn)`, and `seen` beside the merged `reading`.
- `assistant.js`: medicine and count questions use it.

## Data contracts
`capture(options)`: any options mean a further look, with no aim guidance.

## Tool schemas
None.

## Agent flow
None.

## Open decisions
None.

## Risks
- With the strip put down and print still in view, a follow-up takes two more looks before it answers.
- A new strip entirely out of view still gets the old strip's answer, now with the note that it is the earlier one.
