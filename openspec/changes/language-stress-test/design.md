# Design: language-stress-test

## Context
The core decides the facts (`src/safety.js`, `src/expiry.js`) and the language only chooses the words (`src/templates.js`, `src/reply-text/`). `test/voice.test.js` covers naming and switching languages, `test/strip.test.js` covers a strip switch, and `test/reply-text.test.js` covers complete tables. None of them compares one language with another.

## Design decisions

### D1. A stand-in model chooses the action (Proposed)
`setup({ agent: { decide: () => sameAction } })  compare(lang) == compare('en')`
The test is then about what the user is given, not about which words the keyword rules know.
Rejected: keyword rules only, which mostly tests word lists; recorded audio, which needs the server.

### D2. Compare decisions and facts, not sentences (Proposed)
`compare = { screen, tone, dial, cue, sentence ids in order, digits, medicine name }`
Sentences differ by language; these must not. Meaning needs a native speaker.

### D3. Emergency words are checked with no model (Proposed)
`agent: null; hear(emergencyWords[lang]) -> 108 dialled`
Help must not depend on the model, in any voiced language.

## High-level architecture flow
```
test --> setup() stand-in host --> createAssistant --> said, view, cues, dialled --> compare across languages
```

## Low-level component design
One new file, `test/language-stress.test.js`, using `setup`, `reading` and `expired` from `src/testing.js`. Languages: `en, hi, te, kn, ta` and `ur` for the question runs; the 11 voiced languages for the emergency words.

## Data contracts
None new.

## Tool schemas
None.

## Agent flow
The stand-in model returns the same `read_medicine` action whatever the words.

## Open decisions
- None.

## Risks
- The test text is not real speech recognition output.
- Emergency phrases in the newer languages are not reviewed by native speakers, so a pass shows the rules match themselves, not that real people are understood.
