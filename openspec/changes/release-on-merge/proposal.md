# Proposal: release-on-merge

## Why
A merge to `main` publishes nothing. A release needs someone to raise the version and push a tag, so merged code stays unreleased and the version stays at 1.0.0.

## What Changes
- A merge to `main` that changes what is shipped publishes a release by itself.
- The version is the next patch, unless a higher one is written in the package.
- A pushed tag no longer publishes a release.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- `shared-core`: how and when a version is released.

## Impact
Release workflow and README. No change to the core's behaviour or to what an app must supply. Apps still pin a version and move to a new one themselves.
