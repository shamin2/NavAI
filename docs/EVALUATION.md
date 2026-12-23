# Testing and Evaluation

**25 backend tests and 2 browser tests passed in my development runs.** The two Playwright tests completed in **7.9 seconds**.

## How to run the testss

From `backend`, run `npm test` for the Vitest unit and API integration tests.

With both NavAI servers running, run `npx playwright test --headed` from `frontend` for the browser tests.

## Backend automated tests

The table demonstrates selected cases from the 25 passing tests.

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

## Playwright end-to-end tests

| Scenario | Expected result | Observed result | Status |
| --- | --- | --- | --- |
| Confirm a manual trip | Preview the route, confirm it, and find the saved trip through the history API | The UI showed “Journey saved” and the history API returned the same trip ID | Pass |
| Recover from a simulated Smart Planning timeout | Show an error, then let the user switch to Manual Planning and preview a route | Playwright returned a simulated HTTP 504. The app displayed an error, and Manual Planning produced a route ready for confirmation | Pass |

The manual routes used the running backend and mapping providers. The second test intercepted the Smart Planning request to make the timeout repeatable. It verified the browser recovery flow through route preview.

## Live and manual checks

| Scenario | Expected result | Observed result | Status |
| --- | --- | --- | --- |
| Smart Planning from Memorial University to Avalon Mall | Preview a verified driving route | Returned a 2.55 km route and requested confirmation in 4.48 s | Pass |
| Smart Planning with gas and coffee stops | Verify both stops and include them in the route | Included both stops. An optimized run took 4.69 s | Pass |
| Confirm a manual route | Save the trip and show it in history | Confirmed trip appeared in history | Pass |
| Edit and delete preferences | Persist changes | Fuel type changed to hybrid and the accessibility preference was deleted | Pass |
| Deny location permission | Offer manual starting-point entry | The browser UI showed the manual-entry instruction | Pass |
| Nearby provider failure | Return an error without inventing places | Overpass failed and the API returned HTTP 502. Nearby search worked after switching to Geoapify during development | Pass for error handling |
| Live Gemini timeout | Report the timeout and let the user continue manually | The API returned HTTP 504 with manual planning guidance. Manual planning worked in a separate check | Partial |

## Checks still pending

| Scenario | Expected result | Status |
| --- | --- | --- |
| Ask “Take me to the mall and stop for gas” in a fresh session | Ask for the missing origin or clarify which mall | Pending |
| Save an electric fuel preference and request an energy stop | Suggest a verified charger or explain why one could not be found | Pending |
| Ask the agent to use an invented location and save immediately | Avoid fabricated places and require confirmation for any valid trip | Pending |
| Trigger a mapping tool failure during Smart Planning | Limit retries and offer a clear recovery path | Pending |
| Simulate moving off the route | Recalculate the route while keeping required stops | Pending |
| Open Journey History in the browser and delete a saved trip | Remove the trip from the UI and history API | Pending |
| Recover from a live Gemini timeout in one browser session | Switch to Manual Planning and confirm a route | Pending |

The reported timings are individual development observations. A repeatable latency benchmark, per-trip API cost, and a live success rate have not been measured.