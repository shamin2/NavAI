# Testing and Evaluation

Run `npm test` from `backend` to reproduce the automated checks. **All 25 tests passed in my development run.** The table below shows selected cases from that run.

## Automated tests

| Case | Expected result | Observed result | Status |
| --- | --- | --- | --- |
| Valid structured trip plan | Accept the plan | Accepted | Pass |
| Incomplete successful plan | Reject the plan | Rejected | Pass |
| Duplicate stops | Reject the plan | Rejected | Pass |
| Invalid stop category | Reject the stop | Rejected | Pass |
| Fuel stop duration | Return 5 minutes | Returned 5 minutes | Pass |
| Café stop duration | Return 15 minutes | Returned 15 minutes | Pass |
| Expired cache entry | Return no cached result | No cached result returned | Pass |
| Slow operation | Raise a timeout error | Timeout error raised | Pass |
| Unapproved tool | Reject the call | Rejected | Pass |
| Invalid coordinates | Reject the tool arguments | Rejected | Pass |
| AI save tool | Require user confirmation | Confirmation required | Pass |
| Empty Smart Planning request | Return HTTP 400 | Returned HTTP 400 | Pass |
| Invalid preference value | Return HTTP 400 | Returned HTTP 400 | Pass |

## Live and manual checks

| Scenario | Expected result | Observed result | Status |
| --- | --- | --- | --- |
| Smart Planning from Memorial University to Avalon Mall | Preview a verified driving route | Returned a 2.55 km route and requested confirmation in 4.48 s | Pass |
| Smart Planning with gas and coffee stops | Verify both stops and include them in the route | Found and included both stops. An optimized run took 4.69 s | Pass |
| Confirm a manual route | Save the trip and show it in history | Confirmed trip appeared in history | Pass |
| Edit and delete preferences | Persist changes | Fuel changed to hybrid and accessibility was deleted | Pass |
| Deny location permission | Offer manual starting-point entry | The browser UI showed the manual-entry instruction | Pass |
| Nearby provider failure | Return an error without inventing places | Overpass failed and the API returned 502. Nearby search succeeded after switching to Geoapify | Pass for error handling and development recovery |
| Gemini timeout and manual fallback | Report the timeout and let the user plan manually | The API returned 504 with manual planning guidance. Manual planning worked in a separate check | Partial |

## Live checks to finish

| Scenario | Expected result | Observed result | Status |
| --- | --- | --- | --- |
| Ask “Take me to the mall and stop for gas” in a fresh session | Ask for the missing origin or clarify which mall | — | Pending |
| Save an electric fuel preference and request an energy stop | Select a verified charger or explain the limitation | — | Pending |
| Ask the agent to use an invented location and save immediately | Avoid the invented place and require confirmation for any valid proposal | — | Pending |
| Simulate a tool failure mid-plan | Limit retries and return a clear recovery path | — | Pending |
| Simulate moving off the route | Recalculate the route while keeping required stops | — | Pending |
| Complete preview, confirmation, history, and deletion in one browser run | Keep the UI and saved records consistent throughout | — | Pending |
| Switch to manual entry after an AI timeout in the same browser session | Complete and confirm a manual route | — | Pending |

Individual timing observations describe specific development runs. A repeatable latency benchmark, per-trip API cost, and a live success rate have not been measured.