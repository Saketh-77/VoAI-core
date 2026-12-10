## ADDED Requirements

### Requirement: Serious symptoms
When the user reports a serious symptom after taking a medicine, such as trouble breathing or feeling about to faint, the system SHALL first tell them to get anyone with them to help call for emergency help, and to call 108. It SHALL try to open the phone dialer with 108 entered, and SHALL NOT say a call has been made when it cannot know that. Nothing, including the expired warning or the risk question, SHALL delay this instruction.

#### Scenario: Someone nearby
- **WHEN** the user says they cannot breathe properly
- **THEN** the first words tell them to ask anyone with them to help call 108

#### Scenario: Voice comes over the network
- **WHEN** replies are spoken by a network voice that is slow or cannot be reached
- **THEN** the emergency instruction, prepared in advance for the session language, plays without waiting

#### Scenario: Dialer available
- **WHEN** the device can place phone calls and the browser allows it
- **THEN** the dialer opens with 108 entered, or one tap anywhere opens it, and the user is told what to do to place the call

#### Scenario: Dialer unavailable
- **WHEN** the dialer cannot be opened
- **THEN** the system tells the user to dial 108 from a phone or ask someone to, and repeats the number

#### Scenario: Expired medicine
- **WHEN** the medicine is also expired
- **THEN** the emergency instruction comes first and the expired warning follows it
