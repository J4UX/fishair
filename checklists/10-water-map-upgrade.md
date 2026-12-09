# 10 - Upgraded Water Map

## Data

- [x] Add a reproducible waterbody index builder
- [x] Generate a searchable index with 28,778 named waterbodies
- [x] Add deterministic demo bite chances and species assignments
- [x] Add a CMS seed script for fish species, PZW zones, and fishing spots
- [x] Generate a world-minus-Poland mask from the Poland GeoJSON

## Fullscreen map

- [x] Keep the map fullscreen below the global header
- [x] Overlay the search card on the map
- [x] Overlay the filter and list panel on desktop
- [x] Use mobile sheets for the list and filters
- [x] Keep breadcrumbs visible inside the overlay
- [x] Keep the header navigation unchanged

## Water rendering

- [x] Render actual waterbody polygons from CARTO vector tiles
- [x] Add a visible outline around every water polygon
- [x] Style rivers and waterways as lines
- [x] Remove marker clusters and the old dot layer
- [x] Highlight the selected waterbody with a filtered duplicate water layer so the outline stays exact across tile boundaries
- [x] Use a light fill and colored outline for selected water
- [x] Remove the full OSM geometry fetch from the click path
- [x] Remove per-selection auto-fit and dynamic geometry sources
- [x] Dim everything outside Poland with a mask
- [x] Keep the Poland border visible above the mask

## Location

- [x] Add a locate control to the map
- [x] Request browser geolocation on demand
- [x] Fly to the user location
- [x] Show a location marker and accuracy ring
- [x] Show translated permission and unavailable states

## Interaction and performance

- [x] Search by waterbody name with keyboard support
- [x] Fly to a selected search result
- [x] Filter by water type, condition tier, region, and species
- [x] Keep desktop and mobile filters in sync
- [x] Resolve clicks by waterbody name when tiles expose names
- [x] Fall back to a grid-based nearest waterbody lookup at overview zooms
- [x] Remove the full 28,778 item scan from hover and click handlers
- [x] Keep hover resolution name-only so pointer movement stays cheap
- [x] Update selection with `setFilter` and `setPaintProperty` only
- [x] Show the detail panel with live demo conditions and species chances

## Responsive verification

- [x] Desktop map at 1440px
- [x] Tablet map at 768px
- [x] Mobile map, sheets, detail panel, and location at 390px
- [x] No horizontal overflow at checked widths
- [x] No console errors on the map route
- [x] Waterbody click verified on the map and from search
