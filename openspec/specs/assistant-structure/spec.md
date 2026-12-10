# assistant-structure Specification

## Purpose

Code that is easier to change, with behaviour unchanged.

## Requirements

### Requirement: Assistant in separate modules
The system SHALL keep the assistant's pure answer-writing, its model calls, its label reading and its offers in modules of their own in the shared core, each under 600 lines, with behaviour unchanged.

#### Scenario: Behaviour unchanged
- **WHEN** the existing tests run after the split
- **THEN** they all pass without changes to what they expect

#### Scenario: Smaller modules
- **WHEN** the modules are counted
- **THEN** none is over 600 lines
