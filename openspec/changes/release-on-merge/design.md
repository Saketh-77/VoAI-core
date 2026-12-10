# Design: release-on-merge

## Context
`release.yml` runs on a pushed `v*` tag, checks the tag against `package.json`, builds and publishes. Nothing on a merge raises the version or pushes a tag.

## Design decisions
All Agreed 2026-12-10.

| # | Decision | Why |
|---|---|---|
| D1 | `release.yml` runs on a push to `main` instead of on a tag | No manual step |
| D2 | Release only if `src`, `strings.json`, `build.js` or `package.json` differ from the latest release tag | A failed release is picked up by the next merge |
| D3 | Version: `package.json` if higher than the latest tag, else latest tag plus one patch | Nothing to remember; bigger steps stay a choice |
| D4 | The version is written into `package.json` in the workflow only, never committed back | CI needs no write access to `main` |
| D5 | No release if the latest tag is not an ancestor of the commit | Re-running an old run cannot publish old code as the newest version |
| D6 | `ci.yml` drops its own push-to-`main` trigger | `release.yml` already calls it |

Considered and not picked: raising the version by hand in every pull request, with CI failing a code change that does not. `package.json` stays accurate, but it is a manual edit each time and two open pull requests can pick the same number.

## High-level architecture flow
merge to `main` → checks → shipped files changed? → pick version → build → publish release and tag

## Low-level component design
- `.github/release-version.js`: given the latest released version and the `package.json` version, prints the version to release. Tested in `test/release-version.test.js`.
- `release.yml`: fetch all tags, apply D5 and D2, call the script, `npm version <v> --no-git-tag-version --allow-same-version`, build, pack, checksums, `gh release create v<v> --target <commit>`. One release at a time.

## Data contracts
`node .github/release-version.js <latest> <package>` → stdout `X.Y.Z`. Both inputs are `X.Y.Z`.

## Tool schemas
None.

## Agent flow
None.

## Open decisions
None.

## Risks
- A change that breaks the host contract goes out as a patch unless someone raises the version. Apps pin a version, so none breaks without moving to it.
- `package.json` on `main` can lag the latest release.
- Merging this change releases nothing, so the first real run is the next shipped-file merge.
