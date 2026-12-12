## MODIFIED Requirements

### Requirement: Questions are answered in turn
The system SHALL keep a question heard while an answer is being worked out or spoken, and finish that answer before the next. It SHALL keep a queue for each person, of at most three, and SHALL say so when a person asks more. A question about the medicine, its expiry or its pill count SHALL take the place of the newest other one instead of being turned away.

#### Scenario: Asked while speaking
- **WHEN** the user asks the expiry while the name is being spoken
- **THEN** the name is spoken to the end, then the expiry is answered

#### Scenario: Asked while working out
- **WHEN** a second question is heard while the label is still being read
- **THEN** the first is answered, then the second

#### Scenario: More than three
- **WHEN** one person asks a fourth question while three of theirs are waiting
- **THEN** the system says once, after the current answer, that it holds only three, and does not answer the fourth

#### Scenario: Full of other talk
- **WHEN** three other things are waiting and the user asks when the medicine expires
- **THEN** the expiry is kept and answered, and the newest of the others is not

#### Scenario: A queue for each person
- **WHEN** one person has three questions waiting and another asks one
- **THEN** the other person's question is kept and answered

#### Scenario: No offer while waiting
- **WHEN** a question is already waiting as an answer is put together
- **THEN** that answer carries no follow-up offer, and none follows it

## ADDED Requirements

### Requirement: Medicine questions go first
The system SHALL answer waiting questions about the medicine, its expiry or its pill count before other questions, whoever asked, in the order heard. It SHALL then finish the queue of the person it was serving before moving to another's.

#### Scenario: Jumps ahead of the same person's question
- **WHEN** a person has "what is around me" and then "when does it expire" waiting
- **THEN** the expiry is answered first

#### Scenario: Across people
- **WHEN** A has "what is around me" and "when does it expire" waiting and B has "how many pills are left"
- **THEN** the expiry is answered, then the pill count, then what is around

#### Scenario: Back to the current queue
- **WHEN** A is being served and B's pill question has jumped ahead, with other questions of both waiting
- **THEN** A's are answered next, then B's

### Requirement: A reply counts only from the person asked
The system SHALL not take a "yes" or "okay" from a different person as the answer to a question it asked. When it cannot tell who spoke, the reply SHALL count.

#### Scenario: Another voice says yes
- **WHEN** A is asked "Do you understand the risk?" and B says "yes"
- **THEN** it is not confirmed

#### Scenario: Another voice's longer sentence
- **WHEN** A is asked, and B says a longer sentence that the conversation model takes as a yes
- **THEN** it is not confirmed

#### Scenario: The person asked says yes
- **WHEN** A is asked and A says "yes"
- **THEN** it is confirmed

#### Scenario: Another's okay while the medicine moves
- **WHEN** B says "okay" while the app waits for A to move the medicine
- **THEN** the label is read again and the question that follows is still A's

#### Scenario: Okay while the count waits
- **WHEN** someone says "okay" while the app waits to count again
- **THEN** the count goes on

#### Scenario: Voice not known
- **WHEN** a "yes" carries no tag
- **THEN** it counts as it does for one person

### Requirement: The app says who spoke
The system SHALL accept an optional tag for who spoke with each sentence, and SHALL treat sentences without one as the person being served. Its host documentation SHALL say so.

#### Scenario: No tags
- **WHEN** an app sends no tags
- **THEN** there is one queue of three

#### Scenario: Untagged among tagged
- **WHEN** a sentence without a tag is heard while A is being served
- **THEN** it joins A's queue

#### Scenario: Tag documented
- **WHEN** an app developer reads the host contract
- **THEN** it describes the tag
