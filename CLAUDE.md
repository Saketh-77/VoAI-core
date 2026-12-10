# VoAI-core

Before proposing a feature, check [`docs/where-to-work.md`](docs/where-to-work.md): camera, screens, speech engines and the server belong in the app or backend repositories, not here.

Spec-first with OpenSpec: no feature code until the change's spec and design are reviewed and agreed. The ground rules are in `openspec/config.yaml`.

Architecture document:
- `docs/architecture/c4.md` holds two diagrams only, a functional flow and a technical flow, with a few lines of text. It is identical in every Voice for Eyes repository: change it in `voice-for-eyes` first, then copy. Do not add more diagrams or sections.

Checks: `npm test`, `node openspec/check-rules.cjs` and `openspec validate --all`. (`--strict` also reports long wording carried over from voice-for-eyes.)

## Write lock (G4)

When more than one agent is running, only one may write at a time. Before the first write: `mkdir .agent-write.lock` (if it fails, do not write), then put your name in `.agent-write.lock/owner`. Release it with `rm -r .agent-write.lock` when your whole unit of work is checked. Release only your own.
