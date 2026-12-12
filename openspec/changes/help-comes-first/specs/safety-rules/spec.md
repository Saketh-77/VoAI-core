## ADDED Requirements

### Requirement: Nothing stands in the way of help
The system SHALL treat a sentence that asks for help as that, even when it also says yes. No answer prepared before the emergency SHALL be spoken or shown after it, and a dialer that fails SHALL not stop the instruction.

#### Scenario: Yes with an emergency
- **WHEN** the user says "yes chest pain" while a question is open
- **THEN** the emergency instruction is given and 108 is dialled

#### Scenario: Wording that arrives late
- **WHEN** the model's wording for an earlier answer arrives after an emergency
- **THEN** it is not spoken and the emergency screen stays

#### Scenario: A dialer that fails
- **WHEN** the phone cannot dial
- **THEN** the emergency instruction is still spoken
