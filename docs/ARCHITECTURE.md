# NavAI Architecture

NavAI has two ways to plan a driving trip. **Smart Planning** uses Gemini to understand a request and find stops. **Manual Planning** lets the user select their starting point and destination directly. Both flows use verified mapping data, show a route preview, and save the trip only after the user confirms it.

## System overview

```mermaid
flowchart LR
    subgraph Browser["Browser"]
        UI["React interface and Leaflet map"]
        GPS["Browser geolocation"]
        GPS -->|"Coordinates with permission"| UI
    end

    subgraph Backend["Node.js and Express"]
        API["REST controllers and request validation"]
        Agent["Smart Planning agent"]
        Manual["Manual plan service"]
        Maps["Map adapter and cache"]
        Pending["Pending plans in memory"]
        History["Trip confirmation and history"]

        API --> Agent
        API --> Manual
        API --> History
        Agent -->|"Approved map tools"| Maps
        Manual --> Maps
        Agent -->|"Verified trip preview"| Pending
        Manual -->|"Trip preview"| Pending
        History -->|"Look up pending plan on confirmation"| Pending
    end

    subgraph Providers["External providers"]
        Gemini["Gemini: travel intent and tool calls"]
        Geo["Nominatim: address search"]
        Places["Geoapify: nearby places"]
        Routes["OSRM: driving routes"]
    end

    DB[("PostgreSQL")]

    UI <-->|"Requests, previews and saved trips"| API
    Agent <-->|"Prompts, tool calls and results"| Gemini
    Maps --> Geo
    Maps --> Places
    Maps --> Routes
    Agent <-->|"Sessions and preferences"| DB
    History <-->|"Confirmed trips and stops"| DB
```

The browser handles input, location permission, and map display. The backend holds provider credentials, validates incoming requests, and controls database writes.

## Trip-planning flow

```mermaid
flowchart TD
    Start([Start a journey]) --> Mode{"How does the user want to plan?"}

    Mode -->|"Smart Planning"| Request["Describe the trip and any stops"]
    Request --> Context["Load session context and relevant preferences"]
    Context --> AI["Gemini proposes tool calls or a planning response"]
    AI --> Outcome{"What does the planner need?"}

    Outcome -->|"More information"| Clarify["Ask a follow-up question"]
    Clarify --> Reply["User answers in the same session"]
    Reply --> Context

    Outcome -->|"A tool result"| Tool["Validate and run the approved tool"]
    Tool --> Result["Return the result or a controlled tool error"]
    Result --> Limit{"Can planning continue within its limits?"}
    Limit -->|"Yes"| AI
    Limit -->|"No"| Fallback["Show a planning error and offer Manual Planning"]

    Outcome -->|"Ready to finalize"| Verify["Validate the plan and verify selected place IDs"]
    Verify --> Valid{"Is the plan valid?"}
    Valid -->|"Yes"| Route["Calculate the route from verified coordinates"]
    Valid -->|"No"| Fallback
    AI -->|"Timeout or model unavailable"| Fallback

    Mode -->|"Manual Planning"| Select["Search and select locations, or use current location for the start"]
    Fallback -->|"User switches to Manual Planning"| Select
    Select --> Locations{"Are both locations resolved?"}
    Locations -->|"No"| Select
    Locations -->|"Yes"| Route

    Route --> Available{"Was a route returned?"}
    Available -->|"No"| Error["Show a routing error"]
    Available -->|"Yes"| Preview["Show the route, stops and time estimates"]

    Preview --> Confirm{"What does the user choose?"}
    Confirm -->|"Confirm"| Save["Save the trip and stops in PostgreSQL"]
    Confirm -->|"Discard"| Discard["Remove the pending plan"]
    Save --> History([Trip appears in journey history])
    Discard --> End([End without saving])
```

Manual Planning skips Gemini and uses the same mapping providers. It helps when the model is unavailable. If the routing provider itself fails, the app still needs a working route response before it can show a preview.

## How the agent uses tools

Gemini proposes actions. The backend checks the tool name, validates its arguments, and decides whether to execute it. The final plan can only use place IDs returned by the mapping tools during planning.

| Tool | What it does |
| --- | --- |
| `geocode_place` | Resolves a name or address through Nominatim. |
| `search_nearby_places` | Finds places by category through Geoapify. |
| `compute_route` | Gets distance, estimated driving time, and route geometry from OSRM. |
| `estimate_stop_duration` | Applies a rule-based estimate, such as 5 minutes for fuel or 15 for coffee. |
| `finalize_trip_plan` | Submits the itinerary for backend validation. |
| `save_trip` | Requests user confirmation. The tool does not write to the database. |

**Total trip time** combines OSRM’s estimated driving time with the estimated time spent at stops.

## Model and reliability

- The development model was `gemini-3.1-flash-lite`, configured through `GEMINI_MODEL`. The system prompt lives in the backend source.
- Temperature is `0.2` for tool calling and `0.1` for the structured JSON fallback.
- The plan schema checks the response status, message, title, origin and destination IDs, and selected stops. The backend also checks that stop categories and place IDs match verified results.
- The agent bounds tool calls, retries, and planning iterations. The AI planning request targets a 10-second timeout.
- The map adapter caches repeated lookups. The agent can run independent calls in small batches and finalize directly when possible.

## Data and confirmation

| Table | What it stores |
| --- | --- |
| `users` | Demo user records. |
| `sessions` | Short-lived context used for follow-up questions. |
| `trips` | Confirmed journeys and route summaries. |
| `trip_stops` | Ordered stops and estimated visit durations. |
| `preferences` | Explicit settings the user can inspect, update, or delete. |
| `evaluation_events` | Schema for evaluation events. Full event logging was not verified. |

A route preview is kept temporarily in memory. On confirmation, the backend looks up the pending plan and saves the trip and its stops in one database transaction. The pending plan ID is used as an idempotency key to help prevent duplicate saves.

## Engineering decisions and trade-offs

**Mapping providers.** I replaced Overpass with Geoapify after nearby searches returned connection errors and unexpected HTML responses. Keeping provider code in a map adapter let me switch the nearby-search implementation without redesigning the agent.

**Planning latency.** One early multi-stop request took **7.81 seconds**, and a later run took **4.69 seconds** after reducing repeated lookups and extra model calls. These were individual development runs. Per-trip token usage and cost were not measured.

**Current limits.** Route times are estimates without live traffic. Stop selection can introduce detours, and live off-route recalculation still needs browser verification. The local API uses a shared demo user.

See [Security and Privacy](SECURITY.md) for data handling and [Testing and Evaluation](EVALUATION.md) for verified results and pending checks.