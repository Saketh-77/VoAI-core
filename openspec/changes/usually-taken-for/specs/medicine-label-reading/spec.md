## ADDED Requirements

### Requirement: What it is usually taken for
After reading a medicine's details, the system SHALL say in one line what medicines like it are usually taken for, taken only from the bundled ingredient table and worded as general information, followed by the request to confirm with a doctor or pharmacist. It SHALL say nothing of the kind for an expired medicine.

#### Scenario: Usual use
- **WHEN** a medicine whose ingredient is in the table is identified or described
- **THEN** one line says what medicines like it are usually taken for, before the doctor or pharmacist line

#### Scenario: Expired
- **WHEN** the medicine has expired
- **THEN** no usual-use line is said
