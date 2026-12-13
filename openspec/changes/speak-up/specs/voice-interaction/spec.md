## ADDED Requirements

### Requirement: Lines the app says unasked
The core SHALL give a host a spoken greeting and an aiming hint by name, in the current reply language.

#### Scenario: Greeting
- **WHEN** the host asks for the greeting
- **THEN** the core says it is ready, and that the user can show a medicine or ask a question

#### Scenario: Aiming hint
- **WHEN** the host asks for the aiming hint
- **THEN** the core says to hold the medicine in front of the camera, about a hand away
