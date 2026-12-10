# agent-context-and-caching Specification

## Purpose

Smaller, cache-friendly requests to the model.

## Requirements

### Requirement: Shorter history for wording
The system SHALL send the wording call at most the last 4 turns of the conversation. Deciding SHALL keep up to 12.

#### Scenario: Wording history
- **WHEN** the conversation has 12 turns and a reply is worded
- **THEN** the wording call carries 4 of them

#### Scenario: Deciding history
- **WHEN** the conversation has 12 turns and the user's words are decided
- **THEN** the decide call carries all 12

### Requirement: Cloud history stays small
The system SHALL keep at most 4 earlier questions and answers per cloud task.

#### Scenario: Capped
- **WHEN** a sixth scene question is answered
- **THEN** only the last 4 pairs are kept
