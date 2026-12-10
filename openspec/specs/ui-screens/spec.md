# ui-screens Specification

## Purpose

Shows the assistant's state on screen, following the VoAI design export, while voice stays the main way to use the app.

## Requirements

### Requirement: Voice decides the screen
One state machine SHALL choose the screen from what the user said and what the camera could read, following the routing table in the design spec. Buttons SHALL be a fallback that sends the same events.

#### Scenario: Spoken question
- **WHEN** the user asks "What is this tablet?" and the label is readable and in date
- **THEN** screen 3 is shown without any button press

#### Scenario: Button fallback
- **WHEN** the user presses a button instead of speaking
- **THEN** the same screen change happens as for the matching voice command

### Requirement: Global voice commands
The system SHALL accept "back", "start over", "later", "continue", "open settings", a language name and the confirmation words on every screen where the design spec allows them, in the user's language.

#### Scenario: Back
- **WHEN** the user says "back" or its word in a supported language
- **THEN** the previous step of the user's journey is shown

#### Scenario: Start over
- **WHEN** the user says "start over"
- **THEN** screen 1 is shown and a new question is awaited

### Requirement: Finish the task first
"Next" and "settings" SHALL be accepted only when no task is open. Otherwise the system SHALL say "Let's finish this first." and show screen 1b.

#### Scenario: Too early
- **WHEN** the user says "open settings" while a medicine task is open
- **THEN** the system says "Let's finish this first." and shows screen 1b

### Requirement: Pause and resume
On "later" or "I'll come back" from a task screen, the system SHALL show screen 5d, keep listening for "continue", and on "continue" return to the step it left. The medicine SHALL be remembered only in memory while the page is open.

#### Scenario: Resume
- **WHEN** the user says "later" on screen 5 and then "continue"
- **THEN** screen 5d is shown, then screen 5 again with the same medicine

#### Scenario: Page closed
- **WHEN** the page is closed while paused
- **THEN** nothing about the medicine is kept

### Requirement: Retry screens within 3 attempts
Screens 5b Flip or rotate and 5c Taking a photo SHALL be steps within the 3 attempts allowed for an unreadable label. Each move, flip or photo SHALL count as one attempt. The attempt dots SHALL show 3 attempts, and the screen SHALL say and show "Attempt N of 3" instead of "There is no limit". After the third failed attempt, the system SHALL show and say that it cannot confirm the information and ask the user to have someone check the label.

#### Scenario: Second attempt
- **WHEN** the label is still unreadable after the first attempt
- **THEN** screen 5b says "Attempt 2 of 3" and shows two of three dots filled

#### Scenario: Photo counts
- **WHEN** the user says "take photo" and the photo is still unreadable
- **THEN** that counts as one attempt

#### Scenario: Third attempt fails
- **WHEN** the third attempt fails
- **THEN** no further attempt is offered, and the screen and voice say the information cannot be confirmed and ask the user to have someone check the label
