## MODIFIED Requirements

### Requirement: Some words cut in at once
The system SHALL act at once on emergency and unwell words, on commands, and on "stop" or "wait" in any voiced language, stopping the voice and dropping the waiting questions. In English it SHALL also take the usual polite and short ways of asking for quiet. Changing between the camera and the answer view SHALL cancel nothing.

#### Scenario: Emergency
- **WHEN** the user says they cannot breathe during an answer
- **THEN** the voice stops and the emergency instruction is spoken at once

#### Scenario: Stop
- **WHEN** the user says "stop" or "wait" during an answer with questions waiting
- **THEN** the voice stops and none of them is answered

#### Scenario: Stop in Hindi
- **WHEN** the user says "रुको" during an answer
- **THEN** the voice stops

#### Scenario: Command
- **WHEN** the user says "start over" during an answer
- **THEN** it starts over at once and no waiting question is answered

#### Scenario: Stop while reading
- **WHEN** the user says "stop" while the label is being read
- **THEN** the reading is dropped and the app goes back to the start screen

#### Scenario: Camera view
- **WHEN** the user says "show camera" during an answer with a question waiting
- **THEN** the answer goes on and the question is still answered

#### Scenario: Said politely
- **WHEN** the user says "please stop" or "be quiet"
- **THEN** it is taken as "stop"
