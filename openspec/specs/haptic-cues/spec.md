# haptic-cues Specification

## Purpose

What the app says through vibration, and when the core asks for it, in every app that uses the core.

## Requirements

### Requirement: One vibration vocabulary
The core SHALL define the name and pattern of every cue, and offer them to every app from its release.

#### Scenario: Listed patterns
- **WHEN** an app reads the vocabulary
- **THEN** each cue has the pattern listed in the design

#### Scenario: Single file
- **WHEN** the released script is loaded in a JavaScript engine with no modules
- **THEN** the same vocabulary is there

#### Scenario: Counting taps
- **WHEN** the count cue is built for a number from 1 to 10
- **THEN** it has that many taps

#### Scenario: Warnings
- **WHEN** the missing-expiry caution or the expired warning is played
- **THEN** three or four buzzes are felt, four for expired

### Requirement: Cues follow the answer
The core SHALL ask the app to play the cue that belongs to what it is saying: expired medicine, a missing expiry date, how to move the strip, giving up, and a reliable pill count.

#### Scenario: Expired
- **WHEN** the answer says the medicine has expired
- **THEN** the expired cue is asked for before the warning is spoken

#### Scenario: Expiry missing
- **WHEN** an answer concludes that the name is read but the expiry date cannot be, with no further request to move the strip
- **THEN** the caution cue is asked for before that is said

#### Scenario: Move instruction
- **WHEN** the app is told to turn the strip over, move it sideways or change the distance
- **THEN** the matching cue is asked for with the instruction

#### Scenario: Giving up
- **WHEN** the last attempt fails and the answer is not the missing expiry date
- **THEN** the stuck cue is asked for

#### Scenario: Count
- **WHEN** a count of 1 to 10 has been spoken
- **THEN** the count cue is asked for with that number

#### Scenario: No reliable count
- **WHEN** the pills cannot be counted
- **THEN** no count cue is asked for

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

### Requirement: Apps without vibration are unchanged
`haptic` and `stopHaptics` SHALL be optional host functions, and a failure in either SHALL not change what is said or shown.

#### Scenario: No vibration functions
- **WHEN** a host supplies neither
- **THEN** it says and shows the same things, with no added wait

#### Scenario: Vibration fails
- **WHEN** a vibration function fails
- **THEN** the answer is still spoken and shown
