# VoAI-core

VoAI-core is the in-app logic of Voice for Eyes, a voice assistant that reads medicine strips for blind and low-vision people in 11 languages: it decides what to do and say. Safety, dosage and expiry rules are fixed. A language model helps understand questions and word replies, with keyword rules as a fallback. The app supplies the camera, microphone, screen and server calls ([host contract](docs/host-ports.md)).

Used by the [web app](https://github.com/sowmya-dev/voice-for-eyes).

- **How it behaves:** [openspec/specs/](openspec/specs/), and [openspec/changes/](openspec/changes/) for work not finished. `docs/history/` has the designs written before the specs moved here.
- **How it fits:** [docs/architecture/c4.md](docs/architecture/c4.md).
- **New feature?** [docs/where-to-work.md](docs/where-to-work.md) says whether it is built here or in the app and server repositories.

## Use a release

Every [release](https://github.com/Saketh-77/VoAI-core/releases) has three files:

| File | For |
|---|---|
| `voai-core-X.Y.Z.tgz` | JavaScript apps with a bundler or Node |
| `voai-core.js` | Any other JavaScript engine: one script, no modules, defines `VoAICore` |
| `SHA256SUMS` | Checking either file |

Pin a version. A published release is not changed.

**JavaScript app**

```sh
npm install https://github.com/Saketh-77/VoAI-core/releases/download/v1.0.0/voai-core-1.0.0.tgz
```

```js
import { createAssistant, strings } from 'voai-core';
```

**iOS, Android or another engine**

```sh
base=https://github.com/Saketh-77/VoAI-core/releases/download/v1.0.0
curl -fLO $base/voai-core.js -fLO $base/SHA256SUMS
shasum -a 256 -c SHA256SUMS --ignore-missing
```

Load the file in the engine, then call `VoAICore.createAssistant(ports)`. [examples/standalone.js](examples/standalone.js) is a complete host with no device behind it.

## How a change reaches users

VoAI-core is not deployed anywhere itself: each app carries one release of it.

1. A merge here publishes a release.
2. The web app takes it by raising the version in [its package.json](https://github.com/sowmya-dev/voice-for-eyes/blob/main/web/package.json).
3. That merge releases the web app, and the server is then [updated by hand](https://github.com/sowmya-dev/voice-for-eyes#deploy-to-a-server).

## Work on it

```sh
npm ci
npm test
```

A merge to `main` that changes `src/`, `strings.json`, `build.js` or `package.json` publishes a release. It gets the next patch version, or the `version` in `package.json` if you raised that higher.
