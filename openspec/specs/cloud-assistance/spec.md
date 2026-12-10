# cloud-assistance Specification

## Purpose

Optional help from a cloud model, never for safety or dosage.

## Requirements

### Requirement: Never safety or dosage
The cloud SHALL NOT handle safety or dosage answers.

#### Scenario: Dosage question with cloud on
- **WHEN** the user asks a dosage question with cloud assistance enabled
- **THEN** the answer is produced on the device from the printed label
