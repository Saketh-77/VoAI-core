## ADDED Requirements

### Requirement: Interface language
Interface text SHALL come from `strings.json` in the session language and SHALL change only when the session language changes. Translations SHALL be reviewed by native speakers before shipping.

#### Scenario: Language follows speech
- **WHEN** the session language changes to Telugu
- **THEN** screen text and font change to Telugu, and layout stays the same
