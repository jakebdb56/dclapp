# Map experience improvement plan

Phased roadmap for improving the Disney Cruise Fleet Tracker map. Phases 1–5 are implemented.

---

## Phase 1 — Plot status and fleet parity (done)

**Goal:** One consistent model for whether a ship is on the map, shared by markers, fleet drawer, and popups.

**Scope:**

- `live` / `estimated` / `none` plot status via `getPlotStatus()` and `getShipMarkerCoordinate()`
- Fleet summary: e.g. `7 of 8 on map (5 live, 2 estimated) • 1 awaiting position`
- Fleet cards: status badges, map position copy, zoom for estimated ships
- Map: estimated marker badge, tooltips, dashed styling
- Popups: status line, map position, speed, ETA, navigation status when available

**Files:** `public/app.js`, `public/index.html`, `public/styles.css`

---

## Phase 2 — Ship identity and region toolbar (done)

**Goal:** Ships are recognizable at a glance; region controls work on mobile.

**Scope:**

- Disney ship codes in fleet legend and cards (DM, DW, DD, DF, WW, WT, WD, DA)
- Map markers kept generic (shared icon; per-ship map styling removed per product preference)
- Compact region UI: primary regions + “More regions” overflow menu
- Fleet drawer legend: ship color key + live/estimated status

**Files:** `public/app.js`, `public/index.html`, `public/styles.css`

**Effort:** Medium

---

## Phase 3 — Routes, layers, and deep links (done)

**Goal:** Clearer map layers and shareable views.

**Scope:**

- Faded route / destination hint for **estimated** ships (amber dashed line to next port)
- Layer toggles: ships, routes, DCL home ports, parks, decorative waves (waves off by default on mobile)
- URL params: `?ship=<mmsi>` and `?region=<key>`; History API sync on ship/region selection

**Files:** `public/app.js`, `public/index.html`, `public/styles.css`

**Effort:** Medium

---

## Phase 4 — Motion, clustering, and route realism (done)

**Goal:** Smoother updates and more believable sea paths.

**Scope:**

- Animate marker moves between polls (`slideTo` or interpolation); respect `prefers-reduced-motion`
- `leaflet.markercluster` at low zoom when ships overlap
- Geodesic or smoothed polylines; staged path to precomputed or cached maritime routes
- Scale or hide water-wave decor at low zoom

**Files:** `public/app.js`, `public/index.html`, `public/styles.css`

**Effort:** Medium–large

---

## Phase 5 — History, itinerary, and map themes (done)

**Goal:** Deeper “where has she been” and sailing context on the map.

**Scope:**

- Position trail (last N points per MMSI, `localStorage`; Trails layer toggle)
- Sailing context on map: date range, link, overlay when a ship is selected; departure/ending ports from `activeSailing` title when available
- Map themes: Carto Voyager (light) and Dark Matter; Night map toggle, `localStorage`, `?theme=dark`
- Parks fit-bounds: `L.latLngBounds` over all park points with `maxZoom: 4`

**Files:** `public/app.js`, `public/index.html`, `public/styles.css`

**Effort:** Large

---

## Suggested order (quick reference)

| Phase | Focus | Status |
|-------|--------|--------|
| 1 | Plot status, fleet/map parity, richer popups | Done |
| 2 | Ship rotation, per-ship icons, region toolbar | Done |
| 3 | Estimated routes, layer control, URL deep links | Done |
| 4 | Marker animation, clustering, geodesic routes | Done |
| 5 | Track history, sailing overlay, map themes | Done |

---

## Backlog (from original review)

Items not assigned to a single phase; fold in when relevant.

- Keyboard / screen reader: marker labels, `aria-live` on fleet selection
- Split `public/app.js` into modules (`map-ships`, `map-routes`, `map-regions`, `fleet-ui`)
- Lazy-load Leaflet if multi-view returns
- Improve `fitRegionOnMap` for global parks bounds
- Server-side cache for route geometry if using a routing API

---

## Quick wins (if picking one-offs)

1. Unify live vs estimated (Phase 1 — done)
2. Speed + ETA in popups (Phase 1 — done)
3. Collapse region buttons on mobile (Phase 2 — done)
5. Destination hints when AIS is stale (Phase 3)
