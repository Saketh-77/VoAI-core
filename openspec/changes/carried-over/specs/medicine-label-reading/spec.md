## ADDED Requirements

### Requirement: Printed information only
The system SHALL read quantities from printed label text and SHALL NOT guess any label value. The one exception is a count question: the camera MAY count the tablets visible in a strip. A visible count SHALL be stated as what the system can see, and SHALL NOT be used for dosage or dose advice.

#### Scenario: Count question
- **WHEN** the user asks "How many are left in this strip?" and the count is accepted from printed text
- **THEN** the system replies with the number, for example "2."

#### Scenario: Visible tablets counted
- **WHEN** the user asks how many are left, no printed count says so, and the visible tablets can be counted reliably
- **THEN** the system says how many it can see, for example "I can see 4 tablets.", and gives no dose advice

#### Scenario: Count not available
- **WHEN** no count can be accepted from printed text or reliably from the visible tablets
- **THEN** the system does not state a number

### Requirement: Food labels and follow-ups
The system SHALL support food label reading, nutritional information and follow-up questions.

#### Scenario: Nutrition follow-up
- **WHEN** the user asks about nutrition while showing a food label
- **THEN** the system answers from the readable printed information

### Requirement: Two strips in view
When two medicine strips are in view, the system SHALL name each medicine that has a readable name, without mixing their details, and ask the user to show the expiry of both.

#### Scenario: Two readable strips
- **WHEN** the user shows two strips with readable names
- **THEN** the system names both and asks the user to show the expiry of both

#### Scenario: One name unreadable
- **WHEN** only one of the two names is readable
- **THEN** the system names that one, says it cannot read the other, and gives the other no name or purpose
