## MODIFIED Requirements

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
