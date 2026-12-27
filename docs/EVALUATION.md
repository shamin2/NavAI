# Testing and Evaluation

**25 backend tests and 3 Playwright browser tests passed in my development runs.** I also checked multi-stop planning, trip confirmation, preference management, and location permission handling in the local app.

## Run the tests

Run the backend unit and API integration tests:

```bash
cd backend
npm test
```

With both NavAI servers running, open another terminal from the project root and run the browser tests:

```bash
cd frontend
npx playwright test --headed
```

## Automated results

### Backend

Selected cases from the Vitest and Supertest suite:

| Test case | Expected result | Observed result | Status |
| --- | --- | --- | --- |
| Valid structured trip plan | Accept the plan | Accepted | Pass |
| Incomplete successful plan | Reject the plan | Rejected | Pass |
| Duplicate stops | Reject the plan | Rejected | Pass |
| Invalid stop category | Reject the stop | Rejected | Pass |
| Fuel stop duration | Return 5 minutes | Returned 5 minutes | Pass |
| Café stop duration | Return 15 minutes | Returned 15 minutes | Pass |
| Expired cache entry | Return no cached result | No cached result returned | Pass |
| Slow operation | Raise a timeout error | Timeout error raised | Pass |
| Unapproved AI tool | Reject the call | Rejected | Pass |
| Invalid coordinates | Reject the tool arguments | Rejected | Pass |
| AI save tool | Require user confirmation | Confirmation required | Pass |
| Empty Smart Planning request | Return HTTP 400 | Returned HTTP 400 | Pass |
| Invalid preference value | Return HTTP 400 | Returned HTTP 400 | Pass |

### Browser

| Test case | Expected result | Observed result | Status |
| --- | --- | --- | --- |
| Confirm and save a manual trip | Save the confirmed route and retrieve it through the history API | The UI showed “Journey saved” and the API returned the same trip ID | Pass |
| Switch to Manual Planning after a timeout | Show an error and allow a manual route preview | Following a simulated HTTP 504, Manual Planning produced a route ready for confirmation | Pass |
| Keep the previous route after a timeout | Keep the previous route visible and replace it when a later request succeeds | The previous route stayed visible after a simulated HTTP 504. The next successful request replaced it | Pass |

The first two browser tests used the running backend and mapping providers for manual routing. The timeout responses were simulated to make the recovery checks repeatable.

## Live verification

| Scenario | Expected result | Observed result | Status |
| --- | --- | --- | --- |
| Memorial University to Avalon Mall | Preview a verified driving route | Returned a 2.55 km route and requested confirmation in 4.48 s | Pass |
| Smart Planning with gas and coffee stops | Include both requested stops | Included both stops. One development run took 4.69 s | Pass |
| Walmart branch clarification | Ask which location to use when prompted | NavAI asked which branch to use. Kelsey Drive produced a 5.45 km route with a 9-minute driving estimate and zero stops | Pass |
| Confirm a manual route | Save the route and show it in history | Confirmed trip appeared in history | Pass |
| Edit and delete preferences | Save the updated state | Fuel type changed to hybrid and the accessibility preference was deleted | Pass |
| Deny location permission | Offer manual starting-point entry | The browser UI displayed manual-entry instructions | Pass |
| Nearby-search provider failure | Return an error without fabricating places | Overpass failed and the API returned HTTP 502. Nearby search worked after switching to Geoapify during development | Pass for error handling |
| Live Smart Planning timeout | Report the timeout and offer Manual Planning | The API returned HTTP 504 with manual planning guidance. Manual routing was checked separately | Partial |

### Retests after the initial submission

| Scenario | Expected result | Observed result | Status |
| --- | --- | --- | --- |
| Separate driving time from stop time | Show driving time on the dashboard and the full trip estimate in the review | Avalon Mall to Memorial University showed **10 min driving** and **30 min total**, including 15 min for coffee and 5 min for gas | Pass |
| Airport to The Village Shopping Centre with two stops | Return a route preview within the planning limit | The trip timed out under the earlier limit. It completed on retest with **14.32 km**, **23 min driving**, and **two stops** | Pass on retest |

For the airport retest, I increased the overall Smart Planning timeout from **10 to 15 seconds** and updated the prompt to request independent stop searches together. The trip completed with both changes in place.

## Coverage and limits

The checks above cover route planning, saving trips, preference management, and browser recovery from a simulated timeout. Live verification is still limited for preference-driven stop selection, unprompted clarification, off-route recalculation, fabricated-place requests, and mapping-tool failures during Smart Planning. Journey History deletion and recovery from a live AI timeout still need complete browser walkthroughs.

The reported timings are from individual development runs. I did not measure a repeatable latency benchmark, per-trip API cost, or a live success rate.