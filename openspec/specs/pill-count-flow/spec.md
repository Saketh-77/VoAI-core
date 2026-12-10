# pill-count-flow Specification

## Purpose

TBD - created by archiving change pill-count-flow. Update Purpose after archive.

## Requirements

### Requirement: Count by vote across frames
The system SHALL accept the number that the two sharpest colour frames both give. When they differ, it SHALL ask up to two more frames and accept the number given by at least two frames and by more frames than any other number, else no count. A frame with no pocket of either class SHALL NOT vote. With fewer than two usable frames no count SHALL be accepted. Empty pockets SHALL be decided the same way.

#### Scenario: First two frames agree
- **WHEN** the two sharpest frames both show 4 `pill_present` pockets
- **THEN** 4 is the count and the model is asked about no more than those two frames

#### Scenario: More frames settle a disagreement
- **WHEN** four frames show 4, 5, 4 and 4 `pill_present` pockets
- **THEN** 4 is the count

#### Scenario: No clear winner
- **WHEN** four frames show 4, 5, 4 and 5 `pill_present` pockets
- **THEN** no count is accepted

#### Scenario: Frame with no pockets does not vote
- **WHEN** the first three frames show 4, no pocket at all, and 4
- **THEN** 4 is the count

#### Scenario: Too few usable frames
- **WHEN** the camera gives fewer than two usable frames
- **THEN** no count is accepted and the model is not asked

#### Scenario: Empty pockets decided the same way
- **WHEN** four frames show 6, 7, 6 and 6 `no` pockets
- **THEN** 6 used pockets are reported

### Requirement: Reason for no count
When no count is accepted, the system SHALL say why in plain words, in the current language, and ask the person to show the strip again only when that can help: not when the counting service is not working; show the side where tablets show through clear plastic when no pocket is found; hold it still when frames disagree; hold still with more light when frames are too few. The existing requests, the one request per strip and the honest final answer SHALL stay.

#### Scenario: Counting service not working
- **WHEN** the model service is down or its key is not set
- **THEN** the answer says the counting service is not available, asks someone to count, and does not ask the person to show the strip again

#### Scenario: Nothing found asks for the clear side
- **WHEN** the model is reached and finds no pocket of either kind in any frame
- **THEN** the answer asks the person to show the side where the tablets show through clear plastic, held still in good light, states no number, and looks once more

#### Scenario: Frames disagree asks to hold still
- **WHEN** four frames show 4, 5, 4 and 5 `pill_present` pockets
- **THEN** the answer asks the person to hold the strip still, states no number, and looks once more

#### Scenario: Too few frames asks for steadiness and light
- **WHEN** the camera gives fewer than two usable frames
- **THEN** the answer asks the person to hold still and use more light, and states no number

#### Scenario: Still no count after the one request
- **WHEN** the count is still not accepted after the one request for that strip
- **THEN** the answer says it cannot tell how many are left, asks someone to count them, and the app returns to the landing screen

#### Scenario: Reason in another language
- **WHEN** the current language is Hindi and no pocket of either kind is found
- **THEN** the request to turn the strip is in Hindi

### Requirement: At least N tablets
When a detector returns an `approx` reading that at least two frames show, the system SHALL say it as "at least N tablets", never as a plain number, and SHALL NOT remember it as the strip's count.

#### Scenario: Accepted approximate reading
- **WHEN** two frames give `approx` of 29 tablets and 1 unclear pocket
- **THEN** the assistant says it can see at least 29 tablets and 1 pocket was unclear, without asking for the strip again

#### Scenario: Frames differ on the approximate reading
- **WHEN** the frames give different approximate readings and no two are the same
- **THEN** nothing approximate is said, and an unclear frame is not counted as having seen nothing, so the next two frames are still asked

### Requirement: The request names the problem
The system SHALL ask for the strip again with a request that fits the most common `problem` the detector results carry, falling back to the request for `why` and then to the general request.

#### Scenario: Glare
- **WHEN** most frames give no count because of unclear pockets and no approximate reading is accepted
- **THEN** the assistant asks to hold the strip flat, tilt it away from shine and use good light

#### Scenario: Blurry frames
- **WHEN** the detector refused the frames as too blurry
- **THEN** the assistant asks to hold still and use more light

#### Scenario: No problem given
- **WHEN** a detector gives no `problem`
- **THEN** the request is chosen by `why` exactly as before
