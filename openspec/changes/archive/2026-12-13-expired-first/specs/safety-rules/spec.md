## MODIFIED Requirements

### Requirement: Expired warning
For an expired medicine the response SHALL always begin with "Warning: this has expired. Please do not take it." Only the emergency instruction or the feeling-unwell instruction may come before it: no echo of what was heard and no waiting notice. It outranks saving a look or a request: before answering about the strip in hand from what was remembered, the system SHALL take one look, so that a swapped strip gets its own warning.

#### Scenario: Expired medicine
- **WHEN** the accepted expiry date has passed
- **THEN** the first words of the response are the warning, in the reply language

#### Scenario: Swapped strip and a yes
- **WHEN** an offer is made, the user shows an expired strip instead and says "yes"
- **THEN** the answer begins with the warning

#### Scenario: Swapped strip and a count
- **WHEN** a count is remembered and the user shows an expired strip and asks how many are left
- **THEN** the warning is given and nothing of the earlier strip is said

#### Scenario: Swapped strip and a count not yet known
- **WHEN** a label is remembered without a count and the user shows an expired strip and asks how many are left
- **THEN** the warning is given

#### Scenario: Swapped strip and the rest of the print
- **WHEN** the user shows an expired strip and asks what else is written
- **THEN** the answer begins with the warning

#### Scenario: Nothing in front of the warning
- **WHEN** an expired answer would start by saying what was heard
- **THEN** the warning is said first and what was heard follows

#### Scenario: A waiting notice does not go first
- **WHEN** a notice is waiting to be spoken and the next answer carries the warning
- **THEN** the notice waits for a later sentence

## ADDED Requirements

### Requirement: The expired warning is heard to the end
Once an answer is known to carry the expired warning, only an emergency SHALL cut it off, until the warning has been spoken. A command or an "I feel unwell" said in that time SHALL be acted on as soon as the warning ends.

#### Scenario: Stop waits for the warning
- **WHEN** the user says "stop", "wait", "start over" or "later" while the warning is spoken
- **THEN** the warning is finished and the command runs straight after it

#### Scenario: Unwell waits for the warning
- **WHEN** the user says they feel dizzy during the warning, and then "stop"
- **THEN** the warning is finished and the help instruction follows

#### Scenario: An emergency cuts the warning
- **WHEN** the user says they cannot breathe during the warning
- **THEN** the voice stops and the emergency instruction is given

#### Scenario: A held stop does not outlive an emergency
- **WHEN** the user says "stop" and then that they cannot breathe
- **THEN** the emergency instruction is given and the held command does not replace it

#### Scenario: Stop while the warning is being worded
- **WHEN** the user says "stop" while the answer carrying the warning is still being worded
- **THEN** the warning is still spoken

#### Scenario: The repeated warning is heard out too
- **WHEN** the warning is being repeated and the user says "stop"
- **THEN** the repeat is finished

#### Scenario: A button cannot talk over the warning
- **WHEN** the app asks for another sentence during the warning, as a settings button does
- **THEN** it is not spoken over the warning

#### Scenario: Stop cuts in again once the warning is over
- **WHEN** the warning has been said and the user says "stop"
- **THEN** the voice stops at once

#### Scenario: The warning follows its vibration even when a command is said during it
- **WHEN** the user says "start over" while the expired vibration plays
- **THEN** the warning is still spoken
