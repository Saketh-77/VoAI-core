## MODIFIED Requirements

### Requirement: Versioned releases
`VoAI-core` SHALL publish a release when a merge to `main` changes what is shipped (`src/`, `strings.json`, `build.js` or `package.json`) since the latest release. A release SHALL hold a package for the web app and a single script for mobile apps, and a released version SHALL NOT change. The version SHALL be the one in `package.json` when that is higher than the latest release, and otherwise the next patch of the latest release.

#### Scenario: Tagged release
- **WHEN** a change to shipped files is merged and the tests pass
- **THEN** a release with both files is published and tagged as the next patch version

#### Scenario: Higher version written
- **WHEN** a merge raises the version in `package.json` above the latest release
- **THEN** the release has that version

#### Scenario: Nothing shipped changed
- **WHEN** a merge changes no shipped file since the latest release
- **THEN** no release is published

#### Scenario: Failing tests
- **WHEN** a change is merged and a test fails
- **THEN** no release is published

#### Scenario: Reused by another client
- **WHEN** a new client has only a release's files and its instructions
- **THEN** it can load the core, supply the host functions and get a spoken answer
