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
