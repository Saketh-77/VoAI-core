# missing-key-banner Specification

## Purpose

Tells the user which step could not run because its key is missing.

## Requirements

### Requirement: Missing key banner
When one of these steps runs and its key is not set, the system SHALL show a banner saying "Key not set to perform {operation}", in the current language, and SHALL hide it 5 seconds later:

| Step | Operation named | Key |
|---|---|---|
| The user taps the microphone to speak | voice input | Sarvam |
| A request is understood | understanding your question | Sarvam |
| A reply is spoken | spoken replies | Sarvam |
| A label is read | label reading | Google Cloud Vision |
| The user asks for a count | tablet counting | Roboflow, or OpenRouter when `POCKET_DETECTOR` is `vlm` |
| The user asks what is around them | describing surroundings | OpenRouter |
| The user asks a general question | general questions | OpenRouter |

Each step SHALL then go on as it does without the key today. Steps that run while a banner is shown SHALL be added to it, each named once, and the 5 seconds SHALL start again. The banner SHALL NOT be spoken. No banner is shown for a step whose key is set.

#### Scenario: Label read without the Vision key
- **WHEN** the user asks about a label and the Google Cloud Vision key is not set
- **THEN** the banner says "Key not set to perform label reading" for 5 seconds and the label is read on the device

#### Scenario: Count without the Roboflow key
- **WHEN** the user asks how many tablets are left and the Roboflow key is not set
- **THEN** the banner names tablet counting and the app answers as it does today when it cannot count

#### Scenario: Count with the vision model and no OpenRouter key
- **WHEN** `POCKET_DETECTOR` is `vlm`, the user asks how many tablets are left and the OpenRouter key is not set
- **THEN** the banner names tablet counting and the app answers as it does today when it cannot count

#### Scenario: Surroundings without the cloud key
- **WHEN** the user asks what is around them and the OpenRouter key is not set
- **THEN** the banner names describing surroundings and the offline surroundings sentence is spoken

#### Scenario: General question without the cloud key
- **WHEN** the user asks a general question and the OpenRouter key is not set
- **THEN** the banner names general questions and the offline sentence is spoken

#### Scenario: Microphone without the speech key
- **WHEN** the user taps the microphone and the Sarvam key is not set
- **THEN** the banner names voice input and the default question is asked, as today

#### Scenario: Request without the speech key
- **WHEN** a request is answered and the Sarvam key is not set
- **THEN** the banner names understanding your question and spoken replies, and the answer uses the keyword rules and the browser's voice

#### Scenario: Several steps in one request
- **WHEN** a label question is answered with no keys set
- **THEN** one banner names understanding your question, label reading and spoken replies

#### Scenario: Step while the banner shows
- **WHEN** a step without its key runs while the banner is shown
- **THEN** its operation is added once and the banner stays for 5 seconds from that moment

#### Scenario: All keys set
- **WHEN** every step in a request has its key
- **THEN** no banner is shown

#### Scenario: Other language
- **WHEN** the current language is Hindi and a step runs without its key
- **THEN** the banner text and the operation names are in Hindi
