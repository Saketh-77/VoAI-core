## ADDED Requirements

### Requirement: Replay repeated questions
The system SHALL replay the previous answer when a question is repeated about the same label.

#### Scenario: Same label
- **WHEN** the user repeats a question about the same label
- **THEN** the previous answer is replayed

#### Scenario: Different label
- **WHEN** the user repeats a question about a different label
- **THEN** a new answer is produced from the new label
