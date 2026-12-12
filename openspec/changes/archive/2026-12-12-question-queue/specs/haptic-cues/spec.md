## MODIFIED Requirements

### Requirement: Cues keep clear of the voice and of help
The core SHALL not ask for a cue while it is speaking, SHALL leave a silence between a cue and speech, SHALL stop cues when what the user says cuts in, and SHALL delay no emergency or "I feel unwell" instruction.

#### Scenario: Before speech
- **WHEN** a cue comes before a sentence
- **THEN** the sentence starts at least 120 ms after the pattern ends, and 450 ms after it for the expired cue

#### Scenario: After speech
- **WHEN** a cue follows a sentence
- **THEN** it is asked for at least 150 ms after the sentence ends

#### Scenario: Interrupted
- **WHEN** something that cuts in is said while a cue or its sentence is under way
- **THEN** the cue is stopped and the old cue does not follow

#### Scenario: Queued question
- **WHEN** a question is queued while a cue or its sentence is under way
- **THEN** the cue plays as it would have

#### Scenario: Emergency
- **WHEN** an emergency or "I feel unwell" instruction is due
- **THEN** it is spoken at once, with no cue before it
