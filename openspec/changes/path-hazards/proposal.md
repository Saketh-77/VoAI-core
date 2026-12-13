# path-hazards

## Why
On the first walk the owner found two things: path sentences were cut off before they finished, and only objects such as chairs were found. Walls, stairs, potholes, water pots, bags and boxes on the floor must be warned about, loudly and clearly.

## What Changes
- A path sentence that has started is finished. What is said next is what the camera sees when it ends.
- Walls, potholes, pots and bags get their own names, and stairs and potholes are warned at 4 metres.

## Capabilities
- `path-hazards` (new).

## Impact
Path screen only. No other screen, sentence or cue changes. No host function changes: apps send the new names as `label` in `pathFrame`, with `plane: 'ground'` for stairs and potholes.
