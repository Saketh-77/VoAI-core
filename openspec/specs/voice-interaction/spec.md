# voice-interaction Specification

## Purpose

Lets a blind user run the whole assistant by voice, from opening the app to interrupting an answer.

## Requirements

### Requirement: Rule-based intent routing
When the conversation agent is unavailable (see `conversational-agent`), the system SHALL classify each utterance with language-specific keyword rules, without a language model, into one of: identify, safety, dose, general, scene, yes, acknowledge, language, unknown. A short acknowledgement ("understood", "okay", "artham ayyindi", "sare", "sari", "hn", "theek hai", "samajh gaya") SHALL get a short acknowledgement back, not a label read or a request to repeat. Emergency and unwell keywords SHALL be checked first, whether or not the agent is available.

#### Scenario: Recognised intent
- **WHEN** the user asks "What is this tablet?" in a supported language
- **THEN** the utterance is routed to the identify intent

#### Scenario: Asked for the name
- **WHEN** the agent is unavailable and the user asks "What is the name of the tablet?", "tablet ka naam kya hai", "tablet peru enti" or "what is it called"
- **THEN** the utterance is routed to the identify intent

#### Scenario: No rule matches
- **WHEN** no keyword rule matches the utterance
- **THEN** it is routed to the unknown intent

#### Scenario: Acknowledged without the agent
- **WHEN** the agent is unavailable and the user says "understood" or "sare" after an answer that offers nothing more
- **THEN** the system says a short acknowledgement without reading the label, and never that it could not hear

### Requirement: Single interaction pipeline
Every spoken interaction SHALL pass through one pipeline in this order: voice activity detection, language identification, speech-to-text, image processing, OCR, cross-check, intent router, rule engine, response composer, speech, session memory.

#### Scenario: No bypass
- **WHEN** any answer is produced, including one assisted by the cloud
- **THEN** it passes through the rule engine before it is spoken

### Requirement: Questions are answered in turn
The system SHALL keep a question heard while an answer is being worked out or spoken, finish that answer, then answer the waiting questions in the order heard. It SHALL hold at most three, and SHALL say so when more are asked.

#### Scenario: Asked while speaking
- **WHEN** the user asks the expiry while the name is being spoken
- **THEN** the name is spoken to the end, then the expiry is answered

#### Scenario: Asked while working out
- **WHEN** a second question is heard while the label is still being read
- **THEN** the first is answered, then the second

#### Scenario: More than three
- **WHEN** a fourth question is heard while three are waiting
- **THEN** the system says once, after the current answer, that it holds only three, and does not answer the fourth

#### Scenario: No offer while waiting
- **WHEN** a question is already waiting as an answer is put together
- **THEN** that answer carries no follow-up offer, and none follows it

### Requirement: Some words cut in at once
The system SHALL act at once on emergency and unwell words, on commands, and on "stop" or "wait" in any voiced language, stopping the voice and dropping the waiting questions. Changing between the camera and the answer view SHALL cancel nothing.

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

### Requirement: A yes or okay never cuts an answer
The system SHALL not stop an answer for a "yes", "no" or "okay", and SHALL take one as the answer only to a question the user could have heard.

#### Scenario: Okay during an answer
- **WHEN** the user says "okay" during an answer that asks nothing
- **THEN** the answer goes on and nothing follows from the "okay"

#### Scenario: Before the risk question is heard
- **WHEN** the user says "yes" before "Do you understand the risk?" starts
- **THEN** it does not confirm, and the question is still asked

#### Scenario: While the risk question is heard
- **WHEN** the user says "yes" once the question has started
- **THEN** it is confirmed at once

#### Scenario: Yes to an offer
- **WHEN** the user says "yes" while an answer ending in an offer is spoken
- **THEN** the answer is finished, then the offer is accepted

### Requirement: Speech during a request to move the strip
While the system waits for the user to move the strip, it SHALL handle what is said at once. A question that was already waiting SHALL stay until the current one is answered or given up.

#### Scenario: Read again
- **WHEN** the user says "okay" during the wait
- **THEN** the label is read again

#### Scenario: New question in the wait
- **WHEN** the user asks something else during the wait
- **THEN** it is answered at once

#### Scenario: Already waiting
- **WHEN** a question was queued before the request to move
- **THEN** it is answered after the current question ends

### Requirement: The core stops the voice
An app SHALL not have to stop speech itself. The core SHALL stop it only when something cuts in, and its host documentation SHALL say so.

#### Scenario: Queued speech
- **WHEN** a question is queued
- **THEN** the app is not asked to stop the voice or the vibration

#### Scenario: Documented
- **WHEN** an app developer reads the host contract
- **THEN** it says not to stop speech when the user starts to talk, and that `say` must always finish

#### Scenario: An app that still stops
- **WHEN** an app stops the voice itself and a question follows
- **THEN** that question is still answered
