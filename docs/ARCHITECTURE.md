# NavAI Architecture

NavAI supports two ways to plan a driving trip. **Smart Planning** uses Gemini to understand a request and find stops. **Manual Planning** lets the user choose a starting point and destination directly. Both modes show a route preview and save the trip only after the user confirms it.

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
        API -->|"Store preview before confirmation"| Pending
        History -->|"Retrieve preview on confirmation"| Pending
    end

    subgraph Providers["External providers"]
        Gemini["Gemini · Travel intent and tool calls"]
        Geo["Nominatim · Address and area lookup"]
        Places["Geoapify · Nearby places"]
        Routes["OSRM · Driving routes"]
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

The browser handles input, location permission, and map display. The backend holds provider credentials, validates requests, and controls what gets stored. The planning services return a preview to the controller, which creates the pending plan.

## Trip-planning flow

```mermaid
flowchart TD
    Start([Start a journey]) --> Mode{"Choose a planning mode"}

    Mode -->|"Smart Planning"| Request["Describe the trip and any stops"]
    Request --> Context["Load session context and relevant preferences"]
    Context --> AI["Ask Gemini to continue planning"]
    AI --> Outcome{"What did Gemini return?"}

    Outcome -->|"Clarification needed"| Clarify["Ask a follow-up question"]
    Clarify --> Reply["User answers in the same session"]
    Reply --> Context

    Outcome -->|"Tool call"| Tool["Validate and run the approved tool"]
    Tool --> Result["Return the result or a controlled error"]
    Result --> Limit{"Can planning continue within its limits?"}
    Limit -->|"Yes"| AI
    Limit -->|"No"| Fallback["Show an error and suggest Manual Planning"]

    Outcome -->|"Proposed itinerary"| Verify["Validate the plan and its selected place IDs"]
    Verify --> Valid{"Is the plan valid?"}
    Valid -->|"Yes"| Route["Calculate the route using verified coordinates"]
    Valid -->|"No"| Fallback
    AI -->|"Timeout or model unavailable"| Fallback

    Mode -->|"Manual Planning"| Select["Select starting point and destination"]
    Fallback -->|"User switches to Manual Planning"| Select
    Select --> Locations{"Are both locations resolved?"}
    Locations -->|"No"| Select
    Locations -->|"Yes"| Route

    Route --> Available{"Was a route returned?"}
    Available -->|"No"| Error["Return a routing error"]
    Available -->|"Yes"| Pending["Controller stores the pending plan"]
    Pending --> Preview["Show route, stops and time estimates"]

    Preview --> Confirm{"Confirm or discard?"}
    Confirm -->|"Confirm"| Save["Save the trip and stops in PostgreSQL"]
    Confirm -->|"Discard"| Discard["Remove the pending plan"]
    Save --> History([Trip appears in journey history])
    Discard --> End([End without saving])
```

Manual Planning can use browser geolocation for the starting point. It works without a Gemini response and still depends on the mapping providers for place resolution and routing.

## How the agent uses tools

Gemini proposes tool calls. The backend checks the tool name and arguments before execution. The final itinerary can only reference place IDs returned by the mapping tools during planning.

| Tool | What it does |
| --- | --- |
| `geocode_place` | Resolves a name or address through Nominatim. |
| `search_nearby_places` | Finds places by category through Geoapify. |
| `compute_route` | Gets distance, estimated driving time, and route geometry from OSRM. |
| `estimate_stop_duration` | Uses a rule-based estimate, such as 5 minutes for fuel or 15 for coffee. |
| `finalize_trip_plan` | Submits the proposed itinerary for backend validation. |
| `save_trip` | Requests user confirmation. The separate confirmation endpoint handles database writes. |

**Total trip time** adds OSRM’s estimated driving time and the estimated time spent at stops.

## Model and reliability

- The development model was `gemini-3.1-flash-lite`, configured through `GEMINI_MODEL`. The system prompt lives in the backend source.
- Temperature is `0.2` for tool calling and `0.1` for the structured JSON fallback.
- The plan schema checks the status, message, title, origin and destination IDs, and selected stops. The backend validates selected place IDs and stop categories against provider results.
- The agent limits tool calls, retries, and planning iterations. AI planning targets a 10-second timeout.
- The map adapter caches repeated lookups. The agent can run independent calls in small batches and finalize directly when it has enough information.

## Data and confirmation

| Table | What it stores |
| --- | --- |
| `users` | Demo user records. |
| `sessions` | Short-lived conversation context for follow-up questions. |
| `trips` | Confirmed journeys and route summaries. |
| `trip_stops` | Ordered stops and estimated visit durations. |
| `preferences` | Explicit settings the user can inspect, update, or delete. |
| `evaluation_events` | Schema for evaluation events. Full event logging still needs verification. |

The pending preview lives temporarily in memory. On confirmation, the backend looks it up and saves the trip and its stops in one database transaction. The pending plan ID acts as an idempotency key to help prevent duplicate saves.

## Engineering decisions and trade-offs

**Mapping providers.** Overpass returned connection errors and sometimes sent HTML instead of place results. I switched nearby search to Geoapify behind the map adapter, which kept the change separate from the planning logic.

**Planning latency.** One early multi-stop request took **7.81 seconds**. A later run took **4.69 seconds** after reducing repeated lookups and extra model calls. These were individual development runs. Per-trip token usage and cost were not measured.

**Current limits.** Route times are estimates without live traffic. Stop selection can introduce detours. Live off-route recalculation still needs browser verification, and the local API uses a shared demo user.

See [Security and Privacy](SECURITY.md) for data handling and [Testing and Evaluation](EVALUATION.md) for test results and pending checks.