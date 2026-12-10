# flow-metrics Specification

## Purpose

What the assistant records about its results.

## Requirements

### Requirement: Reading results logged
The system SHALL log, for each label read, which fields were found and which were not, and for each count its result (`count`, `empty` and `strips`).

#### Scenario: Label fields found and missing
- **WHEN** a label read finds the name and the expiry but no batch
- **THEN** its entry lists the name and expiry as found and the batch as missing

#### Scenario: Count result logged
- **WHEN** a count gives 4 with 6 used pockets
- **THEN** a `count` entry says count 4, empty 6 and the strips seen
