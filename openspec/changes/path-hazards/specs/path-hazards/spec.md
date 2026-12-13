## ADDED Requirements

### Requirement: Path sentences are finished
A path sentence that has started SHALL be spoken to its end. The one exception is a stop alert, which SHALL be allowed to cut a routine path sentence; nothing SHALL cut a stop alert. While a sentence is spoken, what may not be spoken SHALL NOT count as said, so that the first frame after it decides what is said. The same stop words SHALL NOT be said again within 4 seconds unless the hazard is at least 0.5 metres nearer.

#### Scenario: Routine line finished
- **WHEN** a routine line is being spoken and a nearer routine hazard appears
- **THEN** the line is not cut, and the first frame after it speaks of the nearer hazard

#### Scenario: Stop finished
- **WHEN** a stop alert is being spoken and another hazard comes into danger
- **THEN** the alert is not cut, and the next frame after it warns of the other hazard if it is still there

#### Scenario: Stop over a routine line
- **WHEN** a routine line is being spoken and a hazard comes into danger
- **THEN** the stop alert is said at once

#### Scenario: Hint finished
- **WHEN** the walking-mode hint is being spoken and a routine hazard appears
- **THEN** the hint is not cut

#### Scenario: Lost and found again
- **WHEN** a hazard in danger is lost and found again as a new one within 4 seconds, no nearer
- **THEN** its stop alert is not repeated

### Requirement: Walls, stairs, potholes, pots, bags and boxes
The path sentences SHALL name a wall, stairs, a pothole, a pot, a bag and a box, in every reply language. In danger each SHALL get a stop alert with its name.

#### Scenario: Named
- **WHEN** a frame holds a wall, a pothole, a water pot, a backpack or cardboard
- **THEN** it is called Wall, Pothole, Pot, Bag or Box

#### Scenario: Stairs and wall out loud
- **WHEN** stairs on the ground are 3.5 metres ahead, or a wall 2 metres ahead
- **THEN** "Stop! Stairs." or "Stop! Wall." is said with the danger cue

#### Scenario: Every language
- **WHEN** any reply language is used
- **THEN** each of these names exists in it
