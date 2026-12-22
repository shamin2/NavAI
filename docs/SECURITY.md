# Security and Privacy

NavAI is a local prototype that uses one configured demo user. Anyone who can reach the API can act as that user. A public deployment would require authentication and access checks for each user’s trips, sessions, and preferences.

## What NavAI stores

| Data | How it is used and retained |
| --- | --- |
| Conversation context | Recent messages help with follow-up questions. Sessions expire after 24 hours and can be deleted through the API. |
| Pending trip previews | Kept in memory for up to 15 minutes while the user reviews the route. The user can discard a preview. |
| Confirmed trips | Saved in PostgreSQL until the user deletes them from journey history. |
| Trip preferences | Saved until the user edits or deletes them. |
| Current location | Used when the browser grants permission. NavAI does not maintain a continuous GPS history. |

Saved trips can still reveal travel patterns through their origins, destinations, and stops.

## What goes to providers

- Gemini can receive the trip request, relevant saved preferences, and place results needed for planning.
- Mapping providers receive location queries or coordinates needed for geocoding, nearby search, and routes.
- The browser asks before accessing current location. Users can enter a starting point manually if they decline.

## How the backend limits AI actions

The backend accepts only registered tools and validates inputs such as coordinates, search radius, and place category. The final route must use verified place IDs. The model can propose an itinerary, but saving requires a separate confirmation request from the user.

User messages and external place data are treated as untrusted input. Backend checks, rather than prompt instructions alone, limit which actions the model can trigger. Live adversarial testing is still pending.

## Secrets and database access

Provider keys belong in the backend environment. `backend/.env.example` can document the required variables using placeholders. Keep the real `backend/.env` out of Git and keep provider keys out of the frontend.

The backend uses parameterized database queries, input validation, request limits, and a transaction for saving trips and stops together.