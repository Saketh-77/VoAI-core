## MODIFIED Requirements

### Requirement: Reply language
The system SHALL reply in the spoken language, preferring the Indian language for mixed speech, and SHALL use the last spoken language when there is no voice input. When the spoken language cannot be voiced, the system SHALL reply in Hindi and SHALL say so once in a session.

#### Scenario: Mixed speech
- **WHEN** the user mixes Hindi and English
- **THEN** the reply is in Hindi

#### Scenario: No voice input
- **WHEN** the system must speak without a current utterance
- **THEN** it uses the last spoken language

#### Scenario: Language without a voice
- **WHEN** the spoken language is Assamese and no Assamese voice exists
- **THEN** the reply is in Hindi, and the user is told so once

#### Scenario: Not repeated after a new strip
- **WHEN** a user already told about Hindi shows a different strip and asks again in the same language
- **THEN** the notice is not said again

#### Scenario: Said again after start over
- **WHEN** the user says "start over" and then asks in a language that cannot be voiced
- **THEN** the notice is said once again
