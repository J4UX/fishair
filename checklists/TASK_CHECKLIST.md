# FISH.AIR 2026 UI Revamp - Master Checklist

Status: complete

## Non-negotiable requirements

- [x] Every page outside the homepage has breadcrumbs
- [x] Viewport meta uses width=device-width and initial-scale=1
- [x] Sections and components use grid with gap for spacing, no margin-top or margin-bottom for layout rhythm
- [x] Buttons expose cursor-pointer and complete hover, focus, active, disabled states
- [x] Text inside buttons and icons is never selectable
- [x] No eyebrows above content blocks
- [x] No em dash in user-facing text
- [x] No zoom, grow, shrink, or translate effects on photos and buttons
- [x] No glow effects

## Feature checklists

| # | Feature | Checklist | Status |
|---|---------|-----------|--------|
| 01 | Design system and tokens | [01-design-system.md](./01-design-system.md) | Done |
| 02 | Layout, header, footer, navigation | [02-layout-navigation.md](./02-layout-navigation.md) | Done |
| 03 | Homepage | [03-homepage.md](./03-homepage.md) | Done |
| 04 | Map page | [04-map-page.md](./04-map-page.md) | Done |
| 05 | Alerts page | [05-alerts-page.md](./05-alerts-page.md) | Done |
| 06 | Rybopedia pages | [06-rybopedia-page.md](./06-rybopedia-page.md) | Done |
| 07 | Profile page | [07-profile-page.md](./07-profile-page.md) | Done |
| 08 | Quality, accessibility, anti-AI pass | [08-quality-accessibility.md](./08-quality-accessibility.md) | Done |
| 09 | Verification and release | [09-verification.md](./09-verification.md) | Done |
| 10 | Upgraded water map | [10-water-map-upgrade.md](./10-water-map-upgrade.md) | Done |

## Shared components introduced

- [x] `Container`
- [x] `PageHeader`
- [x] `PageBreadcrumbs`
- [x] `BrandMark`
- [x] `StatCard`
- [x] `EmptyState`

## Feature outcomes

- [x] Rybopedia fish cards link to real subroutes such as `/en/rybopedia/perch`
- [x] Fish detail pages render breadcrumbs and SEO metadata
- [x] Homepage keeps a fullscreen hero video and follows the editorial reference layout
- [x] Map page supports search, waterbody outlines, filters, location, and a live conditions detail panel
- [x] Map dims everything outside Poland and renders actual waterbody polygons instead of dots
- [x] Demo data is reproducible through `npm run build:map-index`, `npm run build:poland-mask`, and `npm run seed:map`

## Completion rule

A feature is complete only when its checklist has no unchecked items and `npm run lint` plus `npx tsc --noEmit` pass.
