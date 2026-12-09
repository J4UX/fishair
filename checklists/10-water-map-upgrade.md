# 10 - Upgraded Water Map

## Branch and data

- [x] Create `feat/upgraded-water-map` before map feature work
- [x] Add a reproducible waterbody index builder
- [x] Generate a searchable index with 28,778 named waterbodies
- [x] Add deterministic demo bite chances and species assignments
- [x] Add a CMS seed script for fish species, PZW zones, and fishing spots

## Map rendering

- [x] Replace the SVG map with MapLibre GL
- [x] Use a Carto vector basemap
- [x] Fit the initial view to the full territory of Poland
- [x] Highlight the Poland outline
- [x] Style inland water and waterways with the FISH.AIR palette
- [x] Cluster 28k markers for performance
- [x] Expand clusters on click
- [x] Select a marker on click
- [x] Show a hover tooltip with name and bite chance
- [x] Keep marker selection free of scale transforms

## Search and filters

- [x] Search by waterbody name with keyboard support
- [x] Fly to a selected search result
- [x] Filter by water type
- [x] Filter by condition tier
- [x] Filter by region
- [x] Filter by fish species
- [x] Keep filter state in sync between desktop sidebar and mobile sheet
- [x] Show unique result counts and reset controls
- [x] Deduplicate the visible list by waterbody name

## Detail panel

- [x] Show type, region, and bite chance
- [x] Load live demo conditions from `/api/fishing-conditions`
- [x] Show water temperature, air temperature, pressure, wind, and cloud cover
- [x] Show per species bite chances
- [x] Show the demo data notice
- [x] Provide a desktop side panel and a mobile bottom panel

## Responsive verification

- [x] Desktop map workspace at 1440px
- [x] Tablet map workspace at 768px
- [x] Mobile map, filters sheet, list sheet, and detail panel at 390px
- [x] No horizontal overflow at any checked width
- [x] No console errors on the map route
