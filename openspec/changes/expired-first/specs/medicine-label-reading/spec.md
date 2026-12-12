## MODIFIED Requirements

### Requirement: Conversational replies
Replies SHALL sound like a person talking. With the conversation agent they are worded by the model around the facts and the safety sentences the rules give (see `conversational-agent`); without it, every sentence comes from a fixed template. Identification SHALL be said as a sentence ("This is Dolo 650, a fever tablet."). When a read takes longer than the first look and part of the label is already read, the system SHALL say once that it is still reading, naming what it has ("I can see Dolo 650. Hold it there, I'm still reading the rest."). After a medicine answer with no warning and no risk question, the system SHALL offer one thing it has not yet told in this session (what the medicine is, then the expiry, then the count, but the count only when a count is already remembered, so that an offer never leads to a request to show the strip; identification tells the name and the expiry) as a yes-or-no question, and a "yes" SHALL be answered from the remembered label after one look. The exact sentences required by the safety and failure-recovery rules SHALL NOT change.

#### Scenario: Identified as a sentence
- **WHEN** the user asks "What is this tablet?" about Dolo 650
- **THEN** the reply begins "This is Dolo 650"

#### Scenario: Still reading
- **WHEN** the name is read but the expiry is not yet, and reading continues
- **THEN** the system says once that it can see the name and is still reading the rest

#### Scenario: Offer what is left
- **WHEN** the user has asked when the tablet expires but not what it is
- **THEN** the reply ends by asking whether they would like to know what this medicine is

#### Scenario: Offer accepted
- **WHEN** the user says "yes" to the offer
- **THEN** the system takes one look and answers from the remembered label

#### Scenario: Nothing left to offer
- **WHEN** the name, the expiry and the count have been told, or only the count is left and no count is remembered
- **THEN** no offer is made

#### Scenario: Count offered only when known
- **WHEN** the tablets were counted in the background and the name and the expiry have been told
- **THEN** the count is offered, and a "yes" is answered from memory after one look

#### Scenario: Count not offered after it failed
- **WHEN** a strip model is configured but no count could be worked out for this strip
- **THEN** the count is not offered

#### Scenario: No offer after a warning
- **WHEN** the answer carries the expired warning or asks "Do you understand the risk?"
- **THEN** no offer is made

### Requirement: Everything printed, by size
The system SHALL keep every line of text that two copies agree on, with its letter size, ranked from the largest letters down in four tiers (largest, larger, large, small, relative to the largest line), and SHALL merge it across reads into the remembered label until the user says "start over". The name SHALL remain the largest line that is not a known non-name. When the user asks what is written ("Read the label", "What else is written?", "What does it say?"), the system SHALL read the kept lines from the largest letters down, at most 8 at a time, then offer to go on. Lines about dosage SHALL be left out of this reading and the user told to ask for the dosage separately, so dosage stays behind its safety rules; an expired label SHALL still begin with the expired warning.

#### Scenario: Ranked by size
- **WHEN** a label has a large name, a medium ingredient line and small manufacturer text
- **THEN** the lines are kept largest first, in that order, with their tiers

#### Scenario: Kept across reads
- **WHEN** the front is read and then the back
- **THEN** the lines of both sides are kept together, each once

#### Scenario: Read everything
- **WHEN** the user asks "What else is written on it?"
- **THEN** after one look the kept lines are read from the largest letters down

#### Scenario: More text
- **WHEN** more than 8 lines are kept and the user says "yes" to going on
- **THEN** the next 8 lines are read

#### Scenario: Dosage left out
- **WHEN** a kept line reads "Dosage: 1 tablet twice daily"
- **THEN** that line is not read out, and the user is told to ask for the dosage separately

#### Scenario: Expired label read out
- **WHEN** the label has expired and the user asks what is written
- **THEN** the reply begins with the expired warning
