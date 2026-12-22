# NavAI

**A driving trip planner that turns a conversation into a route you can review, adjust, and save.**

NavAI gives you two ways to plan a drive. Describe the trip in your own words and let **Smart Planning** help find places along the way, or use **Manual Planning** to choose your starting point and destination yourself. Both flows show the route on a map and let you review it before saving.

[Smart Planning](#smart-planning) · [Manual Planning](#manual-planning) · [Local setup](#local-setup) · [Challenges](#challenges-from-the-build)

## Smart Planning

Smart Planning is useful when you know where you want to go but haven’t picked every stop.

> “Plan a drive from Memorial University to Avalon Mall in St. John’s. Find a gas station and a coffee shop along the way.”

1. **Describe your trip.** Gemini interprets the request and asks a follow-up question if it needs more information.
2. **Find real places.** NavAI looks up the starting point, destination, and requested stops. It can also load relevant saved preferences, such as your fuel type.
3. **Review the route.** The map shows the planned route and each stop. The summary separates estimated driving time from total trip time, which includes the estimated time spent at stops.
4. **Confirm or discard.** The plan stays pending until you confirm it. Confirmed trips appear in your journey history, where you can revisit or delete them.

## Manual Planning

Manual Planning is useful when you already know your starting point and destination, or when the AI planner is temporarily unavailable.

1. **Choose a starting point.** Search by name or address and select a matching result. You can also use your current location if you grant browser permission.
2. **Choose a destination.** Search for the place and select the result you want.
3. **Calculate the route.** NavAI displays the driving route, distance, and estimated travel time.
4. **Review and save.** Check the map and confirm the trip to add it to your history.

Manual Planning works without a Gemini response. It still uses the mapping services to find places and calculate the route.

## How it works

Gemini interprets the request and proposes tool calls. The Express backend checks those calls and looks up places through mapping providers. OSRM calculates the driving route using verified coordinates. The backend adds stop-time estimates and saves the trip to PostgreSQL when the user confirms it.

Trip history and preferences are managed separately. You can edit or delete a preference without removing a saved trip. Short-lived conversation context helps the planner handle follow-up answers, while preferences stay available for future journeys.

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, SCSS, Leaflet |
| Backend | Node.js, Express, TypeScript, PostgreSQL |
| AI | Google Gemini with function calling and structured responses |
| Mapping | Nominatim for address search, Geoapify for nearby places, OSRM for driving routes |
| Testing | Vitest and Supertest |

## Local setup

You’ll need Node.js, npm, a running PostgreSQL instance, and API keys for Gemini and Geoapify.

### 1. Set up PostgreSQL

From the project root, create the local database and locate the SQL schema. Skip `createdb` if `navai` already exists.

```bash
createdb navai
find . -name schema.sql -not -path '*/node_modules/*'
```

Replace `path/to/schema.sql` with the path returned above. If you already have a demo user, reuse that user’s ID instead of inserting a new row.

```bash
psql -v ON_ERROR_STOP=1 -d navai -f path/to/schema.sql
psql -d navai -c "INSERT INTO users (name) VALUES ('Demo User') RETURNING id;"
```

### 2. Configure the backend

Create `backend/.env`. Set the PostgreSQL username and password for your machine, then paste the ID returned by the previous command into `DEMO_USER_ID`.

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

Keep `.env` and real API keys out of Git.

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

Open [http://localhost:5173](http://localhost:5173). You can check the backend at [http://localhost:5001/api/health](http://localhost:5001/api/health).

## Challenges from the build

- **Nearby search was the hardest mapping piece to get reliable.** Google Maps billing blocked the initial setup. Overpass later returned connection errors and sometimes sent an HTML error page with a `200` status. I switched nearby search to Geoapify and verified fuel and café results directly. The map adapter let me make that change without rewriting the trip planner.
- **Gemini sometimes found the right places and still returned an incomplete plan.** I tightened the response schema and added backend checks for required fields, place IDs, and stop categories. I also bounded tool retries and kept manual planning available for timeouts.
- **Multi-stop trips took longer than simple routes.** I ran independent tool calls in small parallel batches, reused repeated lookups, and removed an extra model call when the agent could finalize the plan directly. An early multi-stop request took **7.81 s**, and a later run took **4.69 s**. Those are two development observations, so actual response times will vary.

## Testing and current scope

Run `npm test` from `backend`. All **25 automated tests** passed in my development run. Run `npm run build` in each package to check both builds.

I tested a live fuel-and-coffee trip, manual route confirmation, trip history, preference editing and deletion, and the location-permission fallback. Live checks for preference-driven stop selection and off-route recalculation are still pending. NavAI runs as a local prototype with a shared demo user, and its travel times are estimates without live traffic.

## Project docs

- [Architecture and AI design](docs/ARCHITECTURE.md) — request flow, tools, data model, and design decisions.
- [Security and privacy](docs/SECURITY.md) — what is stored, how keys are handled, and how confirmation works.
- [Testing and evaluation](docs/EVALUATION.md) — expected results, observed results, and pending checks.

## Future Improvements

- **Pick stops with smaller detours.** Compare how much driving time each gas station or café adds to the trip. A nearby stop can still send the driver in the wrong direction.
- **Let users edit the route before saving.** Let someone swap a café, remove a stop, or change the stop order without starting over.
- **Make rerouting easier to trust.** Test off-route recalculation in the browser and show what changed in the route and estimated arrival time.
- **Explain when a preference affects the route.** Show why a charging station or another stop was selected, and say when a preference couldn’t be verified.

## Author

**Shamin Yasar**

I built and integrated the app, configured the database and mapping providers, and tested the main flows in the browser and terminal. I used ChatGPT for help with design, implementation, debugging, and documentation.

[Portfolio](https://shamin-portfolio.netlify.app) · [Email](mailto:shaminyasar2001@gmail.com)