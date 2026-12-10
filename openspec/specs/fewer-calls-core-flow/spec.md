# fewer-calls-core-flow Specification

## Purpose

Fewer service calls in the core flow, and a count of them per turn.

## Requirements

### Requirement: Answer and offer in one reply
The system SHALL say the answer and the follow-up offer as one reply, with one wording call and one voice call. The tablet-count offer, which must wait for the count, SHALL stay a separate reply. No offer SHALL be added where none is made today.

#### Scenario: One reply
- **WHEN** a plain answer is followed by an offer of the expiry or of what the medicine is
- **THEN** one reply holds both, with one wording call and one voice call

#### Scenario: Count offer waits
- **WHEN** the next offer is the count and it is still running
- **THEN** the answer is spoken first and the offer follows as its own reply

#### Scenario: No offer
- **WHEN** the answer is an expired warning, a safety answer or starts a risk check
- **THEN** no offer is added

### Requirement: Fixed lines spoken as written
The system SHALL speak the "hold still" line as the rules write it, without a wording call.

#### Scenario: Hold still
- **WHEN** the app asks the user to hold a partly read strip still
- **THEN** the line is spoken as written and no wording call is made for it

### Requirement: Cloud label reads capped
The system SHALL allow three cloud label reads in one read loop, then read on the device for the rest of that loop.

#### Scenario: Cap reached
- **WHEN** three cloud reads were made and the label is still incomplete
- **THEN** the next pass reads on the device

#### Scenario: Loop ends early
- **WHEN** the label is complete after one cloud read
- **THEN** no more reads are made

#### Scenario: New question
- **WHEN** a new question needs a read
- **THEN** it gets three cloud reads again
