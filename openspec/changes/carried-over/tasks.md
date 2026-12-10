# Tasks

Carried over unfinished from voice-for-eyes. Each keeps its original wording.

## 1. Still to verify
- [ ] 1.8 [Requirement: Cut strip] Detect a cut-off expiry and skip movement retries, with tests. Verify: "Expiry cut off", "Not sure it is cut".
- [ ] 1.3 [Requirement: Printed information only] Answer counts only from accepted printed text. Verify: "Visible tablets counted", "Count question", "Count not available".
- [ ] 1.4 [Requirement: Food labels and follow-ups] Add food label, nutrition and follow-up answers. Verify: "Nutrition follow-up".
- [ ] 1.7 [Requirement: Two strips in view] Handle two strips and keep their details separate, with tests. Verify: "Two readable strips", "One name unreadable".
- [ ] 1.12 [Requirement: Serious symptoms] Give the emergency instruction first and open the dialer with 108, with tests and a check on a real phone. Verify: "Someone nearby", "Voice comes over the network", "Dialer available", "Dialer unavailable", "Expired medicine".
- [ ] 1.2 [Requirement: Replay repeated questions] Implement lookup and replay keyed by label and question, with tests. Verify: "Same label", "Different label".
- [ ] 1.3 [Requirement: Limited cloud use] Restrict cloud calls to the allowed tasks, with tests. Verify: "Local recognition fails".
- [ ] 1.9 [Requirement: Interface language] Load strings by session language, with a test. Have native speakers review translations. Verify: "Language follows speech".
