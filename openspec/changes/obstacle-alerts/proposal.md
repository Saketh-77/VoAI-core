# Proposal: obstacle-alerts

## Why
A white cane finds what is at the user's feet within about a metre. It misses things at head height, such as low signboards and branches, and gives no warning of what is further ahead. The owner asked on 13 December 2026 for camera-based warnings from 20 metres down to under 3 metres (source: `source-2026-12-13.md` in this change; the text ends mid-sentence at "Budget Device Fallback").

## What Changes
Everything is added, and no existing flow is affected: no existing sentence, cue, screen, routing result, model call or prompt changes.
- A new path screen, separate from the medicine screens and driven by voice: "What's ahead?", "Check again", "Start walking mode", "Stop walking mode". Being on it is walking mode.
- A fixed list of whole-sentence path phrases in every reply language, checked after the emergency rules. Every other sentence goes where it goes today.
- Cloud Vision first (owner, 13 December 2026): the phones start with one photo per check, read by Google Cloud Vision through the app server, with distances from where each object meets the floor. On-phone models follow later. The core treats both the same; a frame says which it came from.
- The core decides how near each hazard reported by the phone is, and what to say and play for it: four distance tiers, a stop alert for danger and approaching vehicles, a "crowded path" summary, and the reasons a check could not run.
- The core never says the path is clear or safe.
- Four new vibration cues, and path sentences in every reply language.

Not included: waking the camera near a destination or a road crossing. The product has no route or destination today, and both need maps and a network, while the source asks for offline use. See Open decisions in design.md.

**Every app is affected.** `docs/host-ports.md` gains one optional host function (`watchPath`) and two calls into the core (`pathFrame`, `pathEnd`). A host that leaves `watchPath` out, such as the web app, answers a path phrase with "This phone can't check the path." and is otherwise unchanged. The camera work and the drawing of the path screen are specified in VoAI-iOS and VoAI-Android, change `obstacle-alerts`. voice-for-eyes adds one server route for the Cloud Vision check (change `path-objects`); the model gets no new action.

## Capabilities

### New Capabilities
- `obstacle-alerts`: What the assistant says and plays about hazards on the walking path, and when.

### Modified Capabilities
None.

## Impact
- New `src/obstacles.js` and `src/path-phrases.js`. Additions in `src/haptics.js` (four cues), `src/contract.js` (screen `path`), `src/assistant.js` (two entry points and one check after the emergency rules), `src/templates.js` and `src/reply-text/*.js` (new lines only), `docs/host-ports.md`. `src/intent.js` and `src/agent.js` do not change.
- Release as a new minor version. The apps raise their pinned version when they build their side.
