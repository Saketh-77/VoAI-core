# shared-clients-and-timeouts Specification

## Purpose

Cuts waiting time in the core flow by reusing connections, giving each kind of call a fitting time limit, and not doing more device reading than needed.

## Requirements

### Requirement: Device reading stops early
The system SHALL stop turning the picture on the device reader as soon as every missing name or expiry has been found at some turn and confirmed by a second copy at that turn. The system SHALL record how many turns each read used and how long it took. A reading found at the upright turn SHALL still read no other turn.

#### Scenario: Upright read is enough
- **WHEN** the upright copies give both name and expiry
- **THEN** no quarter turn is read

#### Scenario: A turn confirms what is missing
- **WHEN** one quarter turn shows the missing field and a second copy at that turn agrees
- **THEN** the remaining quarter turns are not read

#### Scenario: No turn confirms
- **WHEN** no quarter turn shows a confirmed missing field
- **THEN** all three quarter turns are read as before and the missing field stays missing

#### Scenario: Cost recorded
- **WHEN** a device read finishes
- **THEN** the log entry for it has the number of turns read and the time in milliseconds
