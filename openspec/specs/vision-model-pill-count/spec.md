# vision-model-pill-count Specification

## Purpose

Count the tablets and empty pockets of a blister strip by having a vision model on OpenRouter read it pocket by pocket, speak a number only when sure, and count without first reading the label.

## Requirements

### Requirement: Count without reading the label
When the user asks how many tablets there are or are left, the system SHALL count the strip first and SHALL NOT read the name or expiry for that answer. It SHALL read the label only when a detector sees used pockets without how many the strip holds: once, without asking, for the printed pack size, asking to see the printed side only if the total is still unknown. A label already remembered SHALL still be used, so its warnings come first; because the strip may have been swapped, the system SHALL first take one look at it.

#### Scenario: Asked for the count
- **WHEN** the user asks how many tablets are left and a detector counts 4 in two agreeing frames
- **THEN** the system says it can see 4 tablets and no label has been read

#### Scenario: Used pockets, pack size printed on the same side
- **WHEN** the detector sees 3 used pockets and no count, and the one label read finds a pack size of 10
- **THEN** the system says the strip holds 10, 3 are used and 7 should be left, with no request to the user

#### Scenario: Used pockets, pack size not printed
- **WHEN** the detector sees 3 used pockets and the one label read finds no pack size
- **THEN** the system says it can see 3 used and asks once to see the side that says how many the strip holds, reads it, and then answers

#### Scenario: Label already known
- **WHEN** the label of this strip was read earlier in the session and it has expired
- **THEN** the expired warning comes first and the count follows, and the label is not read again

#### Scenario: Count not found
- **WHEN** no count can be accepted
- **THEN** the reason and the one request are the same as before this requirement

#### Scenario: Name or expiry asked after a count
- **WHEN** the user has been told the count and then asks for the name or the expiry
- **THEN** the label is read for that answer as for any label question, and the count already given stays on the screen

#### Scenario: Count asked after the name or expiry
- **WHEN** the user has been told the name or expiry and then asks how many tablets are left
- **THEN** the label is not read again and the answer is the count

### Requirement: Empty pockets are told
When a detector reads every pocket and a count is accepted, the answer SHALL also say how many pockets are empty, including none. The empty number is subject to the same agreement between frames as the count, and when frames do not agree on it the count is said alone. A detector that reports only the used pockets is not affected.

#### Scenario: Tablets and empty pockets
- **WHEN** the vision model reads 4 pockets with a tablet and 3 empty, in two agreeing frames
- **THEN** the system says it can see 4 tablets and that 3 pockets are empty

#### Scenario: One empty pocket
- **WHEN** the reading is 5 tablets and 1 empty
- **THEN** the system says it can see 5 tablets and that 1 pocket is empty

#### Scenario: Full strip
- **WHEN** the reading is 10 tablets and no empty pocket
- **THEN** the system says it can see 10 tablets and that none are empty

#### Scenario: Frames disagree on the empty number
- **WHEN** two frames agree on 4 tablets but give 2 and 3 empty
- **THEN** the system says it can see 4 tablets and does not say how many are empty

#### Scenario: Other languages
- **WHEN** the language is Hindi, Telugu or Kannada
- **THEN** the empty sentences are said in that language

### Requirement: Frames asked together
The system SHALL ask the two sharpest frames at the same time and, when they do not agree, the next two at the same time, and SHALL accept a count by the same agreement as before. The answer SHALL NOT wait for one frame before the next is sent.

#### Scenario: Two frames asked together
- **WHEN** the two sharpest frames are asked for a count
- **THEN** both requests are sent before either answer is back, and 4 is accepted when both give 4

#### Scenario: Frames disagree
- **WHEN** the first two frames give 4 and 5
- **THEN** the next two are asked together and a number is accepted only if at least two frames show it and no other number has as many
