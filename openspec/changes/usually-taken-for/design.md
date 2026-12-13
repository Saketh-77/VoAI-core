# Design: usually-taken-for

## Context
The identify and describe answers already name a purpose ("a fever tablet") from the bundled ingredient table and end with "Please confirm with a doctor or pharmacist before taking it."

## Design decisions

### D1. One fixed line per table purpose (Agreed)
`usual.<purposeKey>` for fever, allergy, acidity, pain, antibiotic, sugar and pressure. The words are fixed, never written by a model, and the antibiotic line says "only when a doctor prescribes them". The line is kept word for word like the other safety lines.

### D2. Dropped when expired (Agreed)
The expired-medicine rule already removes the purpose; it removes this line too.

## High-level architecture flow
```
details read -> purpose in table? -> usual.<purpose> -> id.confirm_doctor
```

## Low-level component design
- `answers.js`: the line goes before `id.confirm_doctor` in identify and describe.
- `safety.js`: dropped when expired. `agent.js`: kept word for word.
- `templates.js` and `reply-text/*.js`: seven lines in every reply language.

## Data contracts
None changed.

## Tool schemas
None.

## Agent flow
None.

## Open decisions
None.

## Risks
- The translations have not been checked by a native speaker.
- It is general information only; the doctor or pharmacist line always follows it.
