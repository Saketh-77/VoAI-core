## MODIFIED Requirements

### Requirement: Answer from the remembered label
After a label is complete, the system SHALL answer medicine questions (expiry, dosage, purpose, count) from the remembered label without asking the user to hold the strip again, until the user says "start over". For every medicine question (what it is, the expiry, the dosage, what it contains, a description), and for a "yes" to an offer it has just made, the system SHALL take one look at the camera, with no request to move the strip: if it finds a different name or expiry, that strip replaces the remembered one; otherwise the answer comes from the remembered label, with no request to move the strip.

#### Scenario: Follow-up question
- **WHEN** the label has been read and the user asks "When does it expire?" about the same strip
- **THEN** the system takes one look, finds the same strip, and answers from the remembered label without asking to move the strip

#### Scenario: Different strip, then the expiry
- **WHEN** the user was told about Dolo 650, then shows Crocin and asks "When does it expire?"
- **THEN** Crocin's expiry is given, as a different strip, and never Dolo 650's

#### Scenario: New tablet
- **WHEN** the user asks "What is this tablet?" while showing a different strip
- **THEN** the new label replaces the remembered one

#### Scenario: Same tablet asked again
- **WHEN** the user asks "What is this tablet?" and the look finds nothing new
- **THEN** the answer comes from the remembered label and the user is not asked to move the strip

#### Scenario: Start over
- **WHEN** the user says "start over"
- **THEN** the remembered label is forgotten

#### Scenario: Long pause
- **WHEN** the user asks about the expiry 20 minutes after the label was read
- **THEN** the answer comes from the remembered label

### Requirement: Count gathered with the label
When a strip model is configured, the system SHALL count the visible tablets once, in the background, after a label becomes complete, keep the count with the remembered label, and answer a count question from it, after one look at the label and after counting once more to see whether the strip has changed (the remembered count is used when that count fails). The background count SHALL be tried once for a strip and not again after later answers about it; it SHALL be tried again only when the user says they took a tablet, asks for the count, or shows a different strip. The system SHALL forget the count when the user says they took a tablet.

#### Scenario: Count remembered
- **WHEN** the label was read, the count was accepted, and the user asks "How many are left?"
- **THEN** the remembered count is given after one look, without asking the user to move the strip

#### Scenario: No recount after each answer
- **WHEN** the background count found nothing and the user asks two more questions about the same strip
- **THEN** the strip model is not called again

#### Scenario: Tablet taken
- **WHEN** the user says they took a tablet
- **THEN** the remembered count is forgotten and the next count question reads the camera
