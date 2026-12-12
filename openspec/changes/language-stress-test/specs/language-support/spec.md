## ADDED Requirements

### Requirement: Same facts in every language
The system SHALL give the same warning, screen, vibration, medicine name, dates and numbers for the same request about the same label, whatever the language, and SHALL carry nothing from an earlier label into an answer about a new one.

#### Scenario: Languages in a row
- **WHEN** questions follow each other in English, Hindi, Telugu, Kannada, Tamil and Urdu
- **THEN** each reply is in the language of its question, with Urdu answered in Hindi

#### Scenario: Same label, switching back and forth
- **WHEN** the same questions about one expired label are asked in different languages, switching back and forth
- **THEN** every language gives the same warning, screen, vibration, name, dates and numbers

#### Scenario: New label, new language
- **WHEN** a different label is shown and asked about in another language
- **THEN** no detail of the earlier label is in the answer

#### Scenario: No voice, then a new strip
- **WHEN** an Urdu speaker is answered in Hindi and then shows a different strip
- **THEN** the Hindi notice is not said again

#### Scenario: Mixed speech
- **WHEN** the user mixes Hindi or Telugu with English
- **THEN** the reply is in the Indian language

#### Scenario: Emergency without the model
- **WHEN** the model is unavailable and emergency words are said in any voiced language
- **THEN** the emergency instruction is spoken and 108 is dialled
