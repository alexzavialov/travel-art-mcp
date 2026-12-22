# travel.art MCP

Model Context Protocol server for [travel.art](https://travel.art/) — verified art-travel data for AI agents.
Live at **https://mcp.travel.art/** (Streamable HTTP, request/response). Public, no sign-up. All tools are read-only except the trip-room tools, which write only to a shared room opened by its secret link.

Since v2.0.0 the server reads travel.art's live database, so answers are as current as the site:
every result carries a `guideUrl` to cite and a `lastVerified` date for the facts.

## Tools

| Tool | What it answers |
|---|---|
| `find_art_events` | Biennales, art fairs, festivals and major exhibitions: dates, city, venues, ticket prices by tier, status (scheduled / postponed / cancelled). Filters: text, city, country, type, date range. Ended events are left out unless asked for. |
| `get_event` | Everything for one event: every venue with address and coordinates, prices with conditions, day-by-day hours, highlights, FAQ, other events in the city at the same time, nearby places to eat and stay. |
| `find_museum_guide` | Museum visitor guides (Louvre, Vatican Museums, Uffizi, British Museum, Prado, Met, MoMA…): prices, booking advice, hours, closed days, entrance, essential works in viewing order. |
| `check_museum_day` | Is the museum open on a date, the hours, which rooms are closed — and, for room-by-room routes (British Museum), the status of every stop on that date and the looking time left. |
| `find_layover_itinerary` | Art trips for a 3–6 hour connection from hub airports: transfer time and fare, minimum layover, what to see, days to avoid. |
| `find_places` | Where to eat, stay, and what else is near a museum, fair or city guide — address, coordinates, an editor's note, official website and directions link. |
| `get_city_itinerary` | A 2–3 day art itinerary for a city, its museum routes, events on your dates, and cities within reach by train or car. |
| `recommend_art_trip` | A trip plan for a city from published guides only: events on the dates, museums, itinerary, layovers, nearby cities. |
| `what_changed` | Visitor facts travel.art has re-verified and changed since a date: new or holiday hours, closures, price changes, announced or moved dates, corrections — each with before/after, the dates it applies and the official source. Filters: since, city, about (museum, event, layover or guide), facet. Poll with `since` = the previous `nextSince` to keep a saved answer or trip current. |
| `watch` | A watch list of up to 20 events, museums, guides and cities — nothing stored, the key encodes the list. Returns the current state of each item and three permanent feeds of verified changes: JSON (`https://travel.art/watch/<key>.json`, `?since=`), Atom (`.xml`) for RSS readers and scheduled monitoring tasks, and a calendar (`webcal://travel.art/watch/<key>.ics`) whose events update when dates move. `what_changed` with `watch = <key>` returns the same changes. |
| `create_trip_room` | A shared trip room for a group: one invite link friends open without an account; each person votes In / Maybe / Seen it / Skip on events and museums and marks free days. Checks the list against verified facts (museum closed that day, show ends before the trip, cancelled) and lists other events on during the trip. `art_week` starts from Hong Kong or Doha Art Week with its main fairs and dates. Returns the invite link and the user's personal `member_token`. |
| `join_trip_room` | Joins a room from its invite link (`https://travel.art/r/<room>/`) with a nickname; returns the user's `member_token`. |
| `get_trip_room` | The room with the user's `member_token`: items with verified facts, votes and tallies, who is free when and the best days, conflicts, a day-by-day plan, fact changes for the list, recent activity. Nicknames are member-typed data. |
| `update_trip_room` | Acts as the user: add or remove items, vote, mark days, set a museum day, change dates (owner). All changes in one call apply together or not at all. |
| `leave_trip_room` | Leaves the room and erases the user's nickname, votes and dates; the owner can delete the room for everyone. Rooms are erased 30 days after the trip. |

## Connect

**Remote (recommended)** — any client that supports Streamable HTTP:

```json
{
  "mcpServers": {
    "travel-art": { "url": "https://mcp.travel.art/" }
  }
}
```

**Local stdio** — for clients that only run local servers. `src/stdio.mjs` is a zero-dependency bridge
(Node 20+): it forwards each JSON-RPC message to https://mcp.travel.art/ and prints the reply.

```json
{
  "mcpServers": {
    "travel-art": { "command": "npx", "args": ["-y", "github:alexzavialov/travel-art-mcp"] }
  }
}
```

or from a clone: `node src/stdio.mjs` (override the endpoint with `MCP_URL`).

## Try it

```bash
curl https://mcp.travel.art/health

curl -X POST https://mcp.travel.art/ -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"check_museum_day","arguments":{"museum":"British Museum","date":"2027-01-16"}}}'
```

## Notes

- Protocol versions `2025-06-18`, `2025-03-26`, `2024-11-05`. No SSE stream: `GET` with `Accept: text/event-stream` returns 405.
- v1 tool names, arguments and response fields are kept; v2 adds `get_event`, `check_museum_day`, `find_places`, `get_city_itinerary`; v2.1 adds `what_changed`; v2.2 adds `watch` and the watch-list feeds; v2.3 adds trip rooms (`create_trip_room`, `join_trip_room`, `get_trip_room`, `update_trip_room`, `leave_trip_room`).
- A plain-text overview for LLMs, generated from the same database: https://travel.art/llms.txt
- The server code lives with the travel.art site; this repository holds the registry manifest (`server.json`) and the stdio bridge.
- Listed in the official MCP Registry as `art.travel/mcp`.

## Contact

[mcp@travel.art](mailto:mcp@travel.art) · License: MIT
