## ADDED Requirements

### Requirement: Emergencies said plainly are recognised
The system SHALL recognise, without the conversation model, plain statements that someone is not breathing, is choking, has collapsed, is having a seizure or a heart attack, has chest pain, or that an ambulance is needed.

#### Scenario: Said plainly
- **WHEN** someone says "Grandpa is not breathing" or "call an ambulance"
- **THEN** the emergency instruction is given at once

#### Scenario: Ordinary questions stay ordinary
- **WHEN** the user asks when the medicine expires or how many are left
- **THEN** it is not treated as an emergency
