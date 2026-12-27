# NavAI

**A driving trip planner with natural-language requests, verified stops, and a route you can review before saving.**

Describe your trip in **Smart Planning**, or pick your own starting point and destination in **Manual Planning**. Both modes show an interactive map, estimated driving time, and a preview you can confirm or discard.

[Smart Planning](#smart-planning) · [Manual Planning](#manual-planning) · [Improvements since submission](#improvements-since-submission) · [Local setup](#local-setup) · [Testing](#testing) · [Contact](#contact)

## Smart Planning

Use Smart Planning when you know where you’re going but haven’t picked all your stops.

> Plan a drive from Memorial University to Avalon Mall in St. John’s. Stop for gas first, then coffee.

1. **Describe your trip.** Include a starting point, a destination, and any stops you want. NavAI can ask a follow-up question if a location is ambiguous.
2. **Find places along the way.** The planner looks up real locations and can use relevant saved preferences, such as your fuel type.
3. **Review the route.** The map shows the starting point, stops, and destination. The dashboard shows estimated driving time, and the trip review shows the estimated total with stops.
4. **Confirm or discard.** Confirmed trips appear in **Journey History**, where you can review or delete them.

## Manual Planning

Use Manual Planning when you already know both locations or when the AI planner is unavailable.

1. **Choose a starting point.** Search by name or address, or use your current location with browser permission.
2. **Choose a destination.** Search for the place and select the matching result.
3. **Calculate and review the route.** Check the map, distance, and estimated driving time. Confirm the trip if you want to save it.

Manual Planning uses the mapping providers directly and works without a Gemini response.

## How It Works

Gemini interprets Smart Planning requests and proposes tool calls. The Express backend checks the tool arguments and verifies selected place IDs against mapping results. OSRM calculates the driving route from those coordinates. When the user confirms the preview, the backend saves the trip and its stops to PostgreSQL.

Preferences and journey history are managed separately. Users can edit or delete preferences such as fuel type and usual destination. Short-lived conversation context helps the planner handle follow-up questions.

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, SCSS, Leaflet |
| Backend | Node.js, Express, TypeScript, PostgreSQL |
| AI | Google Gemini with function calling and structured responses |
| Mapping | Nominatim for address lookup, Geoapify for nearby places, OSRM for driving routes |
| Testing | Vitest, Supertest, Playwright |

## Improvements Since Submission

| Improvement | What changed |
| --- | --- |
| **Clearer time estimates** | The dashboard now shows driving time separately from the total in the trip review. The Avalon Mall to Memorial University test showed **10 minutes of driving** and **30 minutes total**, including the coffee and fuel stops. |
| **Previous route stays visible** | The app keeps the previous route on screen while planning a new trip. If the new request times out, a notice explains that the previous route is still being shown. A successful request replaces it. |
| **Multi-stop planning** | I increased the overall planning timeout from **10 to 15 seconds** and updated the prompt to request independent stop searches together. The airport-to-Village trip that previously timed out succeeded on retest. |
| **Timeout recovery test and timing logs** | I added a Playwright test that verifies the previous route survives a simulated timeout and gets replaced on success. Optional timing logs show how long model calls, place lookups, and route calculation take. |

## Local Setup

You’ll need **Node.js and npm**, a running **PostgreSQL** instance, and API keys for **Gemini** and **Geoapify**.

### 1. Set up PostgreSQL

From the repository root, create the database and apply the schema. Skip `createdb` if `navai` already exists.

```bash
createdb navai
psql -v ON_ERROR_STOP=1 -d navai -f backend/database/schema.sql
```

Create a demo user and copy the returned ID. If you already have a demo user, reuse its ID.

```bash
psql -d navai -c "INSERT INTO users (name) VALUES ('Demo User') RETURNING id;"
```

### 2. Configure the backend

Create `backend/.env` and replace the placeholders with your local settings.

```dotenv
PORT=5001
CLIENT_URL=http://localhost:5173

DB_HOST=localhost
DB_PORT=5432
DB_NAME=navai
DB_USER=your_postgres_username
DB_PASSWORD=
DEMO_USER_ID=your_demo_user_id

GEMINI_API_KEY=your_gemini_key
GEMINI_MODEL=gemini-3.1-flash-lite
GEOAPIFY_API_KEY=your_geoapify_key
```

Set `DB_PASSWORD` if your PostgreSQL setup requires one. Keep the real `.env` file out of Git.

### 3. Start NavAI

Open two terminals from the repository root.

**Backend**

```bash
cd backend
npm ci
npm run dev
```

**Frontend**

```bash
cd frontend
npm ci
npm run dev
```

Open the [NavAI dashboard](http://localhost:5173). You can check that the API is running at the [backend health endpoint](http://localhost:5001/api/health).

## Testing

**25 backend tests and 3 Playwright browser tests passed** in my development runs.

- **Backend:** Run `npm test` from `backend` for the unit and API integration tests.
- **Browser:** With both servers running, run `npx playwright test --headed` from `frontend`. On a fresh setup, run `npx playwright install chromium` first.
- **Build:** Run `npm run build` in both packages.

The [evaluation report](docs/EVALUATION.md) contains expected results, observed results, and live retests. The Playwright timeout tests use simulated HTTP 504 responses.

## Current Scope

NavAI is a local prototype with a shared demo user. Driving times are estimates without live traffic. Live verification of off-route recalculation and preference-driven stop selection is still limited. A useful next improvement would be to compare candidate stops by the extra driving time each one adds to the route.

## Project Docs

- [Architecture and AI Design](docs/ARCHITECTURE.md)
- [Security and Privacy](docs/SECURITY.md)
- [Testing and Evaluation](docs/EVALUATION.md)

## Contact

**Shamin Yasar**

I integrated the frontend and backend, configured the database and external providers, and tested the main workflows. I used **Codex and Claude** to help with implementation, debugging, and documentation.

[Portfolio](https://shamin-portfolio.netlify.app) · [syasar@mun.ca](mailto:syasar@mun.ca)

Map data © OpenStreetMap contributors. Nearby places are provided by Geoapify and driving routes by OSRM.