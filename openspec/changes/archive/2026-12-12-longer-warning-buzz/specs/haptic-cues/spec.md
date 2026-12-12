# Spec Delta

## MODIFIED Requirements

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
