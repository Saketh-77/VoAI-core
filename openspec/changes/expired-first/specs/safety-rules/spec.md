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
