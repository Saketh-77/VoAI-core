## ADDED Requirements

### Requirement: Path requests
The core SHALL understand a fixed list of path phrases in every reply language ("What's ahead?", "Anything in my way?", "Check the path", "Start walking mode", "Open walking mode", "Stop walking mode"), matched as whole sentences after the emergency rules and before the model, and SHALL pass them to the host. Nothing else SHALL change: no other sentence is routed differently, and the model's actions, prompt and replies stay as they are.

#### Scenario: What's ahead
- **WHEN** the user says "What's ahead?" or "Anything in my way?", in any reply language, on any screen while no label is being read
- **THEN** the core shows the path screen and asks the host for a look at the path, without calling the model

#### Scenario: Walking mode
- **WHEN** the user says "Start walking mode" or "Stop walking mode"
- **THEN** the core shows the path screen or leaves it, and says that walking mode is on or off

#### Scenario: Emergencies first
- **WHEN** a sentence matches both an emergency rule and a path phrase
- **THEN** it is handled as an emergency, as today

#### Scenario: Phone cannot check
- **WHEN** a path phrase is said and the host has no `watchPath`, or `watchPath` returns false
- **THEN** the core says the phone cannot check the path and the screen does not change

#### Scenario: Existing phrases unchanged
- **WHEN** every phrase in the existing intent, agent and assistant tests is handled
- **THEN** each gets the same intent, model call, reply and screen as before this change, and none matches a path phrase

#### Scenario: Room questions unchanged
- **WHEN** the user says "What's around me?" or "What's in front of me?"
- **THEN** it is answered as a room description, as today

#### Scenario: Model unchanged
- **WHEN** the model is asked to understand any sentence
- **THEN** its actions, values and prompt are the same as before this change

### Requirement: Path screen
The core SHALL show path checking on a screen of its own, `path`, separate from the medicine screens, and SHALL let the user reach it, use it and leave it by voice alone, in every reply language; buttons SHALL send the same events. While it is shown, walking mode is on; leaving it SHALL turn walking mode off. The View SHALL carry a `path` key on this screen only, and every other screen's View SHALL be exactly as before.

#### Scenario: By voice
- **WHEN** the user says "Open walking mode", then "What's ahead?", then "Check again", then "Stop walking mode", with no button pressed
- **THEN** the path screen is shown, a look runs twice, and the screen is left

#### Scenario: Button fallback
- **WHEN** the user presses the path screen's look or stop button instead of speaking
- **THEN** the same happens as for "What's ahead?" or "Stop walking mode"

#### Scenario: Global commands
- **WHEN** the user says a language name, "open settings" or an emergency phrase on the path screen
- **THEN** each is handled exactly as the existing rules handle it on the landing screen, and walking mode is turned off when the screen changes

#### Scenario: Entering
- **WHEN** a path phrase is understood on any screen while no label is being read
- **THEN** the path screen is shown, and the host is asked to turn walking mode on

#### Scenario: What it shows
- **WHEN** the path screen is shown
- **THEN** its View has the watch state (watching, resting, hold the phone upright, paused), the nearest hazard's name, distance, tier and side when there is one, and the last path sentence said

#### Scenario: Leaving
- **WHEN** the user says "Stop walking mode", "stop", "back" or "start over" on the path screen
- **THEN** the host is asked to turn walking mode off; "back" shows the screen before the path screen, the others show the landing screen

#### Scenario: Medicine question
- **WHEN** the user asks about a medicine, or says anything else not meant for the path screen, while on it
- **THEN** walking mode stays on, neither the medicine flow nor the model is run, and the core says, at most every 20 seconds, to say "back" for medicines

#### Scenario: In front of me
- **WHEN** the user says "What's in front of me?" or "What's around me?" on the path screen, in any reply language
- **THEN** it is a look at the path; on every other screen it is a room description, as before

#### Scenario: Other screens unchanged
- **WHEN** any screen other than `path` is shown
- **THEN** its View is exactly the same as before this change, with no `path` key

#### Scenario: Back from a medicine screen
- **WHEN** the user went from the path screen to a medicine screen and says "back"
- **THEN** the screen shown is the one the existing rules choose, because the path screen is not part of the medicine journey

### Requirement: Distance tiers
The core SHALL place each hazard reported by the host in a tier by its distance: horizon from 15 to 20 metres, mid from 10 to under 15, near from 3 to under 10, and danger under 3. Hazards at head height or on the ground SHALL count as danger under 4 metres. A hazard from the phone's own models SHALL count only after the host has reported it in two of the last three frames; a hazard from a cloud check SHALL count at once.

#### Scenario: Tier bounds
- **WHEN** hazards are reported at 20, 15, 14.9, 10, 9.9, 3 and 2.9 metres at body height
- **THEN** they fall in horizon, horizon, mid, mid, near, near and danger

#### Scenario: Head and ground
- **WHEN** a hazard at head height or on the ground is reported at 3.9 metres
- **THEN** it is in danger

#### Scenario: Beyond 20 metres
- **WHEN** a hazard is reported beyond 20 metres
- **THEN** nothing is said or played for it

#### Scenario: Flicker
- **WHEN** a hazard from the phone's models appears in only one of three frames in a row
- **THEN** nothing is said or played for it

#### Scenario: Cloud check
- **WHEN** a single cloud check reports a chair at 4 metres
- **THEN** it counts at once and is in near

#### Scenario: Moving away
- **WHEN** a hazard's distance moves into a farther tier
- **THEN** its tier changes only after it has stayed there for 1 second; a nearer tier applies at once

### Requirement: Tier alerts
For the nearest hazard the core SHALL play the tier's cue at the tier's rhythm, keeping it between frames until a newer frame or 2 seconds after the last, and SHALL say the tier's sentence no more often than the tier allows: horizon, no cue and one sentence per 8 seconds; mid, a cue every 1.5 seconds and one sentence per 5; near, a cue every 0.5 seconds and one sentence per 3, naming the free side. Path alerts SHALL never be spoken over another answer, and come only on the path screen.

#### Scenario: Horizon
- **WHEN** the nearest hazard is in horizon for 7 seconds
- **THEN** "Path blocked about 20 metres ahead." or its distance is said once, and nothing vibrates

#### Scenario: Mid
- **WHEN** the nearest hazard is a chair in mid
- **THEN** the mid cue plays every 1.5 seconds and "Chair about 15 metres ahead." is said no more than every 5 seconds

#### Scenario: Near with a free side
- **WHEN** the nearest hazard is a pole-like object at 6.4 metres with the right side free
- **THEN** the near cue plays every 0.5 seconds and "Something 6 metres, step right." is said no more than every 3 seconds

#### Scenario: Near and blocked
- **WHEN** the nearest hazard is in near and the host reports no free side
- **THEN** the sentence says the path is blocked at that distance

#### Scenario: Nearer tier
- **WHEN** the nearest hazard moves into a nearer tier
- **THEN** its sentence is said at once, whatever the time since the last one

#### Scenario: Distances
- **WHEN** a distance of 10 metres or more is said
- **THEN** it is rounded to the nearest 5 and said as "about"; under 10 it is the whole number of metres rounded down, at least 1

#### Scenario: Stale sentence
- **WHEN** a path sentence cannot start within 1 second of being decided
- **THEN** it is dropped

#### Scenario: Not over an answer
- **WHEN** the core is speaking any other answer
- **THEN** no horizon, mid or near sentence or cue starts until it ends

#### Scenario: Between cloud checks
- **WHEN** a chair in near is reported by a cloud check and the next check comes 1.5 seconds later
- **THEN** the near cue plays every 0.5 seconds in between, and stops 2 seconds after the last check if none follows

#### Scenario: Only on the path screen
- **WHEN** a path frame arrives while another screen is shown
- **THEN** it is ignored

### Requirement: Danger stop
For a hazard in danger, or a vehicle the host reports as approaching fast, the core SHALL play the danger cue and, 450 milliseconds after it ends, say a stop sentence for that hazard. It SHALL not repeat the stop alert unless the hazard has come 0.5 metres closer and 2 seconds have passed.

#### Scenario: Danger
- **WHEN** a chair enters danger
- **THEN** the danger cue plays and "Stop! Chair." starts 450 ms after it ends

#### Scenario: Vehicle approaching
- **WHEN** the host reports a vehicle as approaching, at any distance up to 20 metres
- **THEN** the danger cue plays and "Stop! Vehicle approaching." is said

#### Scenario: Head height and drop
- **WHEN** the danger is a hazard at head height, or a drop in the ground
- **THEN** "Stop! Something at head height." or "Stop! Steps down." is said

#### Scenario: Standing still
- **WHEN** the hazard stays in danger and comes no closer
- **THEN** the stop alert is not repeated

#### Scenario: Closer
- **WHEN** the hazard comes 0.5 metres closer and 2 seconds have passed since the last stop alert
- **THEN** the stop alert is given again

#### Scenario: During an answer
- **WHEN** a hazard enters danger while the core is speaking another sentence
- **THEN** that sentence finishes, and the stop alert comes next, before any queued question is answered

### Requirement: Crowded path
When more than 5 different hazards reach mid or near within 15 seconds, the core SHALL say once "Crowded path ahead, walk slowly with your cane." and give no mid or near cue or sentence for the next 5 seconds. Danger alerts SHALL not be held back.

#### Scenario: Crowded
- **WHEN** a sixth different hazard reaches mid or near within 15 seconds
- **THEN** the crowded sentence is said and mid and near alerts stop for 5 seconds

#### Scenario: Danger still told
- **WHEN** a hazard enters danger during those 5 seconds
- **THEN** the stop alert is given

#### Scenario: Not repeated
- **WHEN** the path is still crowded 20 seconds later
- **THEN** the crowded sentence is not said again until 30 seconds have passed since the last one

### Requirement: Never says clear
The core SHALL never say that the path is clear or safe. When a look the user asked for finds nothing, it SHALL play the clear cue and say that nothing was seen and to keep using the cane. In walking mode it SHALL only play the clear cue.

#### Scenario: Look finds nothing
- **WHEN** a look ends with no hazard reported
- **THEN** the clear cue plays and "I don't see anything ahead. Keep using your cane." is said

#### Scenario: Walking finds nothing
- **WHEN** a look started by walking mode ends with no hazard reported
- **THEN** only the clear cue plays

#### Scenario: Cleared
- **WHEN** the last hazard has not been reported for 1 second after an alert
- **THEN** the clear cue plays once and nothing is said

#### Scenario: No clear words
- **WHEN** every path sentence in every reply language is checked
- **THEN** none says the path is clear or safe

### Requirement: Reasons a check could not run
When the host reports why a look could not run or is limited, the core SHALL say it once per look: phone not held upright, too dark, phone too slow (warnings only up to 10 metres), phone too hot, battery low, models missing, camera in use, no internet, cloud help switched off, the cloud key not set, the cloud service down, a slow connection, or too many checks. A look started by walking mode SHALL say nothing when the phone is in a pocket.

#### Scenario: Held wrong
- **WHEN** the host reports the phone is not held upright for a look the user asked for
- **THEN** "Hold the phone at chest level, facing forward." is said once

#### Scenario: Pocket while walking
- **WHEN** the host reports a pocket for a look started by walking mode
- **THEN** nothing is said

#### Scenario: Each reason
- **WHEN** the host reports dark, slow, hot, battery, no models or camera in use
- **THEN** the matching sentence is said once for that look

#### Scenario: Cloud reasons
- **WHEN** the host reports no internet, cloud help off, key not set, service down, slow connection or too many checks
- **THEN** the matching sentence is said once for that look, and none of them says the path is clear

#### Scenario: Camera in use
- **WHEN** a path phrase is said while a medicine label is being read
- **THEN** the camera-in-use sentence is said after the reading's own sentence ends, and the reading, its answers and its screens are unchanged

### Requirement: Path cue patterns
The core SHALL add four cues to its vibration vocabulary: clear, one 25 ms tap at 0.47 strength; mid, one 30 ms pulse at 0.51; near, one 30 ms pulse at 0.63; danger, three pulses of 90, 90 and 120 ms with 70 ms gaps at full strength, followed by 450 ms of silence before speech. Existing cues SHALL not change.

#### Scenario: Patterns
- **WHEN** an app reads the four path cues
- **THEN** each has the pattern above

#### Scenario: Released script
- **WHEN** the released script is loaded in a JavaScript engine with no modules
- **THEN** the four cues are in the vocabulary

#### Scenario: Existing cues
- **WHEN** the existing cues are read
- **THEN** each pattern is the same as before

### Requirement: Path sentences in every language
Every path sentence and hazard name SHALL exist in every reply language, with numbers written as digits. Names from the phone's detector and from Cloud Vision SHALL both be understood, in any letter case. A hazard the core has no name for SHALL be called "something".

#### Scenario: All languages
- **WHEN** each path sentence is built in each reply language
- **THEN** it exists and contains its distance as digits where it has one

#### Scenario: Cloud names
- **WHEN** a cloud check reports "Chair", "Table", "Person", "Door" or "Stairs"
- **THEN** each is said by its name in the reply language

#### Scenario: Unknown name
- **WHEN** the host reports a hazard with a name the core does not know, or none
- **THEN** it is called "something"
