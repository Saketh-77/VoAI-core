# label-image-processing Specification

## Purpose

Gets trustworthy text from blurred, glared and embossed labels captured by shaky hands.

## Requirements

### Requirement: Two-copy agreement
The system SHALL run OCR on every processed image and accept a name, expiry, dosage or count only when two copies agree.

#### Scenario: Agreement
- **WHEN** two processed copies read the same value
- **THEN** the value is accepted

#### Scenario: No agreement
- **WHEN** no two copies read the same value
- **THEN** the value is treated as unreadable and is not spoken

### Requirement: Turned label
A strip can print the name and the expiry in different directions, so orientation SHALL be chosen per field. When the upright reading lacks the medicine name or the expiry, the system SHALL read the averaged copy turned by 90, 180 and 270 degrees, and for each missing field SHALL confirm it with a second copy at a turn whose read found it, accepting the field only when the two copies agree. Fields accepted upright SHALL be kept. Text positions SHALL be reported in the camera's own orientation. When the upright reading gives both the name and the expiry, the system SHALL NOT read any turned copy.

#### Scenario: Upside-down strip
- **WHEN** the strip is held upside down
- **THEN** the system reads the name and expiry from the copy turned by 180 degrees

#### Scenario: Sideways strip
- **WHEN** the strip is held sideways
- **THEN** the system reads the label from the copy turned by 90 or 270 degrees, and any movement request uses directions in the camera's orientation

#### Scenario: Upright strip
- **WHEN** the upright reading gives the name and the expiry
- **THEN** no turned copy is read

#### Scenario: Vertical name, horizontal expiry
- **WHEN** the expiry is printed across the strip and the name runs along it, vertically
- **THEN** the expiry is accepted from the upright copies and the name from the turned copies, in the same read

### Requirement: Count needs a full pocket
The system SHALL accept a count of the full pockets it can see only when the whole strip and at least one full pocket are found, so that a model that cannot see tablets never reports zero. A model with no full-pocket class SHALL only report empty pockets, for the count worked out from the printed total. A detector that gives no strip outline SHALL NOT give a count on its own, because a strip cut off by the frame cannot be told from a whole one. The exception is a model whose classes mark each pocket it sees as holding a pill (`pill_present`) or empty (`no`): its count SHALL be the number of `pill_present` pockets, with no strip outline and no printed text needed, and a count of zero SHALL be accepted when only `no` pockets are found. These two class names SHALL be read without `ROBOFLOW_CLASS_MAP`.

#### Scenario: Model without a full-pocket class
- **WHEN** the strip and empty pockets are found but no full pocket
- **THEN** no count is accepted

#### Scenario: Full pockets found
- **WHEN** the whole strip and at least one full pocket are found
- **THEN** the number of full pockets is the count

#### Scenario: No outline, no count
- **WHEN** a detector without the `pill_present` and `no` classes points at 7 tablets but gives no strip outline, and no other detector gives one
- **THEN** no count is accepted

#### Scenario: Pockets with and without a pill
- **WHEN** both colour frames find 6 `pill_present` and 4 `no` pockets
- **THEN** 6 is the count, with no strip outline and no printed text

#### Scenario: Only empty pockets
- **WHEN** both colour frames find 4 `no` pockets and no `pill_present` pocket
- **THEN** 0 is the count

### Requirement: Label read by two readers
When the conversation agent is available, the text read from a label SHALL also be read by Sarvam's model, which returns the brand name, the generic line, the per-strip count and every label with its value as it understands the layout, values out of line with their labels included. Nothing the model returns SHALL be used unless it is found in the text read from the label. The model's reading SHALL fill what the rules did not find (a name from large letters that is not a maker's name, the generic line, the per-strip count, entries), and SHALL NOT replace what the rules found. The expiry SHALL be accepted when the two readers agree, or when only one of them found one and it passes the date rules; when they give different expiries, neither SHALL be used. Without the model, the rules alone SHALL read the label.

#### Scenario: Misaligned values understood
- **WHEN** the rules cannot pair a machine-printed date and the model pairs it with "Exp. Date"
- **THEN** that expiry is used, as the value is in the text and is a valid date

#### Scenario: Value not in the text
- **WHEN** the model returns a batch number or date that the text read from the label does not contain
- **THEN** it is dropped

#### Scenario: Readers disagree on the expiry
- **WHEN** the rules read one expiry and the model another
- **THEN** no expiry is accepted, and the expiry is said as not found

#### Scenario: No model
- **WHEN** the conversation agent is unavailable
- **THEN** the rules alone read the label, as before

### Requirement: Chosen reader then device reader
The system SHALL read a label with the chosen text reader, SHALL use the device reader whenever the chosen one gives no result, and SHALL accept a field read by a server reader only when its two pictures agree.

#### Scenario: Chosen reader gives nothing
- **WHEN** the chosen reader returns no result
- **THEN** the device reader reads the label

#### Scenario: Two pictures disagree
- **WHEN** a blurred label makes the raw frame misread the price and the cleaned copy read it correctly
- **THEN** no price is spoken, while the expiry both read the same is accepted
