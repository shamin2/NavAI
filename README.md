# NavAI

**A driving trip planner that turns a conversation into a route you can review and save.**

Use **Smart Planning** to describe a trip and find stops along the way, or **Manual Planning** to choose your starting point and destination yourself. Both modes show a route on the map and let you confirm it before saving.

[Smart Planning](#smart-planning) · [Manual Planning](#manual-planning) · [Improvements since submission](#improvements-since-submission) · [Local setup](#local-setup) · [Testing](#testing)

## Smart Planning

> Plan a drive from Memorial University to Avalon Mall in St. John’s. Find a gas station and a coffee shop along the way.

1. **Describe your trip.** Gemini interprets the request and can ask a follow-up question if it needs more information.
2. **Find real places.** NavAI looks up the starting point, destination, and requested stops. It can load relevant saved preferences, such as your fuel type.
3. **Review the route.** The dashboard shows the estimated driving time. The trip review includes the time spent at stops.
4. **Confirm or discard.** Confirmed trips appear in Journey History, where you can revisit or delete them.

## Manual Planning

1. **Choose a starting point.** Search by name or address, or use your current location with browser permission.
2. **Choose a destination.** Search for the place and select the matching result.
3. **Calculate and review the route.** Check the map, distance, and driving estimate. Confirm the trip to save it.

Manual Planning uses the mapping providers directly and remains available if Gemini times out.

## Improvements Since Submission

- **Clearer travel estimates.** The dashboard now shows driving time separately from time spent at stops. In one live test, the drive from Avalon Mall to Memorial University showed **10 minutes of driving** and **30 minutes total** after adding coffee and gas stops.
- **Keep the last route when a new request fails.** The previous route stays visible with a notice while a new trip is being planned. A successful request replaces it. A timeout leaves it available.
- **More time for multi-stop requests.** I increased the overall Smart Planning timeout from **10 to 15 seconds** and updated the prompt to request independent stop searches together. The airport-to-Village trip succeeded on retest after those changes.
- **Better timeout diagnostics and coverage.** Optional timing logs show how long Gemini calls, place searches, and route calculation take. A new Playwright test verifies that the previous route survives a simulated timeout and can be replaced by the next successful request.

## How It Works

Gemini proposes tool calls for the trip. The Express backend validates them, looks up places through mapping providers, and sends verified coordinates to OSRM for routing. The trip and its stops are saved to PostgreSQL after confirmation.

Conversation context helps with follow-up questions. Saved preferences are stored separately and can be edited or deleted.

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, SCSS, Leaflet |
| Backend | Node.js, Express, TypeScript, PostgreSQL |
| AI | Google Gemini with function calling and structured responses |
| Mapping | Nominatim for address search, Geoapify for nearby places, OSRM for driving routes |
| Testing | Vitest, Supertest, Playwright |

## Local Setup

You’ll need Node.js, npm, a running PostgreSQL instance, and API keys for Gemini and Geoapify.

### 1

Replace your root `README.md` with this version. I kept your Smart and Manual Planning walkthroughs, replaced **Challenges from the build** with **Improvements Since Submission**, and fixed the Markdown links and setup commands. I credited Codex and Claude for development assistance and left out any changes we haven’t verified on your Mac.

````markdown
# NavAI

**A driving trip planner that turns a conversation into a route you can review and save.**

Use **Smart Planning** to describe a trip in your own words and find stops along the way, or use **Manual Planning** to pick your starting point and destination directly. Both modes show a map preview before you decide whether to save the trip.

[Smart Planning](#smart-planning) · [Manual Planning](#manual-planning) · [Improvements Since Submission](#improvements-since-submission) · [Local Setup](#local-setup) · [Testing](#testing)

## Smart Planning

> Plan a drive from Memorial University to Avalon Mall in St. John’s. Find a gas station and a coffee shop along the way.

1. **Describe your trip.** NavAI interprets your request and asks a follow-up question when it needs more information.
2. **Find places.** The planner looks up the starting point, destination, and requested stops. It can use relevant saved preferences, such as fuel type.
3. **Review the route.** The dashboard shows the estimated driving time. The trip review shows the stops and the estimated total with stops included.
4. **Confirm or discard.** Confirmed trips appear in Journey History, where you can revisit or delete them.

## Manual Planning

1. Search for a starting point and select a result, or use your current location with browser permission.
2. Search for and select your destination.
3. Calculate the route, review it on the map, and confirm it if you want to save it.

Manual Planning uses the mapping services directly, so it’s available when the AI planner times out.

## Improvements Since Submission

These updates were made after the original assessment submission.

| Improvement | What changed |
| --- | --- |
| **Clearer trip times** | The dashboard shows driving time, and the trip review includes estimated time at stops. In the Avalon Mall to Memorial University test, the app showed **10 minutes driving** and **30 minutes total**. |
| **Previous route stays visible** | Starting another request keeps the previous route on screen with a notice. If the request times out, the old route stays available until a new route is ready. |
| **Multi-stop planning** | I increased the overall planning timeout from **10 to 15 seconds** and updated the prompt to request independent stop searches in the same round. The airport-to-Village trip that previously timed out succeeded on retest. |
| **Testing and diagnostics** | I added optional timing logs for the planning steps and a Playwright test that checks a successful trip, a simulated timeout on the next request, and a successful replacement route. |

## How It Works

Gemini interprets Smart Planning requests and proposes tool calls. The Express backend validates those calls and looks up places with the mapping providers. OSRM calculates the route using verified coordinates. Confirming the preview saves the trip and its stops to PostgreSQL.

Saved preferences belong to the user and are managed separately from trip history. The user can edit or delete preferences, while short-lived conversation context helps with follow-up questions.

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, SCSS, Leaflet |
| Backend | Node.js, Express, TypeScript, PostgreSQL |
| AI | Gemini with function calling and structured responses |
| Mapping | Nominatim for address search, Geoapify for nearby places, OSRM for driving routes |
| Testing | Vitest, Supertest, Playwright |

## Local Setup

You’ll need Node.js, npm, a running PostgreSQL instance, and API keys for Gemini and Geoapify.

### 1. Set up PostgreSQL

From the project root, create the database and apply the schema. Skip `createdb` if `navai` already exists.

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

Set `DB_PASSWORD` if your local PostgreSQL setup requires one. Keep `.env` and real API keys out of Git.

### 3. Run the app

Open two terminals from the project root.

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

Open [NavAI](http://localhost:5173). You can check the backend at [http://localhost:5001/api/health](http://localhost:5001/api/health).

## Testing

**25 backend tests and 3 Playwright browser tests passed** in my development runs.

- Run `npm test` from `backend` for the unit and API integration tests.
- With both servers running, run `npx playwright test --headed` from `frontend`. If it’s your first Playwright run on the machine, run `npx playwright install chromium` first.
- Run `npm run build` in each package to check the frontend and backend builds.

See [Testing and Evaluation](docs/EVALUATION.md) for observed results and pending checks.

## Current Scope and Future Improvements

NavAI runs locally with a shared demo user. Driving times are estimates without live traffic. Multi-stop requests can still time out, and Manual Planning remains available as a fallback.

Next, I’d verify off-route recalculation and preference-based stop selection in more live scenarios. I’d also compare stops by the extra driving time they add and let users swap or remove a stop without starting over.

## Project Docs

- [Architecture and AI design](docs/ARCHITECTURE.md)
- [Security and privacy](docs/SECURITY.md)
- [Testing and evaluation](docs/EVALUATION.md)

## Author

**Shamin Yasar**

I developed and integrated NavAI, configured the database and external providers, and tested the main workflows. I used **Codex and Claude** to help with implementation, debugging, and documentation.

[Portfolio](https://shamin-portfolio.netlify.app) · [Email](mailto:shaminyasar2001@gmail.com)

Map data © OpenStreetMap contributors. Nearby places are provided by Geoapify and driving routes by OSRM.