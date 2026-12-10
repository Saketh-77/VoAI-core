## ADDED Requirements

### Requirement: Cut strip
When the system can tell that the part of a strip with the expiry has been cut off, it SHALL say that the strip is cut and it cannot see the expiry, and ask the user to have someone check it. It SHALL NOT ask the user to move the medicine for that expiry. This replaces the unreadable-label steps.

#### Scenario: Expiry cut off
- **WHEN** the system can tell that the expiry has been cut off
- **THEN** it says the strip is cut and the expiry cannot be seen, asks the user to have someone check, and asks for no moves

#### Scenario: Not sure it is cut
- **WHEN** the system cannot tell whether the strip is cut
- **THEN** the unreadable-label steps apply
