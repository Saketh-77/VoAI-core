# Spec Delta

## MODIFIED Requirements

### Requirement: Answer from the remembered label
After a label is complete, the system SHALL answer medicine questions (expiry, dosage, purpose, count) from the remembered label without asking the user to hold the strip again, until the user says "start over". For every medicine question (what it is, the expiry, the dosage, what it contains, a description), and for a "yes" to an offer it has just made, the system SHALL take one look at the camera, with no request to move the strip: if it finds a different name or expiry, that strip replaces the remembered one; otherwise the answer comes from the remembered label, with no request to move the strip. A look that sees print but reads neither a name nor an expiry SHALL be followed by up to two more looks, and an answer from memory about a strip that no look confirmed SHALL say that it is about the one shown earlier. The look SHALL ask for no aim guidance. A question about whether it may be taken, and a request to read everything, SHALL look and speak of the strip in the same way.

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
- **THEN** the answer comes from the remembered label, says it is about the strip shown earlier, and the user is not asked to move the strip

#### Scenario: Start over
- **WHEN** the user says "start over"
- **THEN** the remembered label is forgotten

#### Scenario: Long pause
- **WHEN** the user asks about the expiry 20 minutes after the label was read
- **THEN** the answer comes from the remembered label

#### Scenario: New strip seen badly
- **WHEN** the first look at a different strip reads neither its name nor its expiry and a later one does
- **THEN** the new strip is described, as a different strip, and the old one is not mentioned

#### Scenario: Other questions about a new strip
- **WHEN** the user asks "Is this safe for me?" or "What else is written on it?" of a strip the first look could not tell
- **THEN** the new strip's print is what is said

#### Scenario: Look cannot tell
- **WHEN** no look reads a name or an expiry
- **THEN** the answer says it is about the strip shown earlier and names it
