#!/usr/bin/env node
/**
 * Build the compact searchable waterbody index used by the map page.
 *
 * Input: an Overpass API JSON export with an `elements` array. Each element
 * must have a `center` and an optional `tags.name`.
 *
 * Usage:
 *   node scripts/build-waterbody-index.mjs path/to/poland-waterbodies.json
 *
 * Output: public/data/waterbodies.json
 */

import fs from "node:fs"
import path from "node:path"

const input = process.argv[2]

if (!input) {
  console.error("Usage: node scripts/build-waterbody-index.mjs <overpass-export.json>")
  process.exit(1)
}

const raw = JSON.parse(fs.readFileSync(input, "utf8"))

if (!Array.isArray(raw.elements)) {
  console.error('Input file must contain an "elements" array')
  process.exit(1)
}

function resolveType(tags = {}) {
  if (tags.waterway) return "river"
  if (tags.water === "reservoir") return "reservoir"
  return "lake"
}

const seen = new Set()
const rows = []

for (const element of raw.elements) {
  const name = element.tags?.name
    ?.replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")
    .trim()
  const lat = element.center?.lat
  const lon = element.center?.lon

  if (!name || name.length < 2 || !/[\p{L}\p{N}]/u.test(name)) continue
  if (lat === undefined || lon === undefined) continue

  const key = `${name}|${lat.toFixed(4)}|${lon.toFixed(4)}`
  if (seen.has(key)) continue
  seen.add(key)

  rows.push([
    name,
    resolveType(element.tags),
    Math.round(lat * 1e5) / 1e5,
    Math.round(lon * 1e5) / 1e5,
    `${element.type}/${element.id}`,
  ])
}

rows.sort((a, b) => a[0].localeCompare(b[0], "pl"))

const outputDir = path.resolve(process.cwd(), "public/data")
fs.mkdirSync(outputDir, { recursive: true })

const outputFile = path.join(outputDir, "waterbodies.json")
fs.writeFileSync(outputFile, JSON.stringify(rows))

const sizeMb = (fs.statSync(outputFile).size / 1024 / 1024).toFixed(2)
console.log(`Wrote ${rows.length.toLocaleString("pl")} waterbodies to ${outputFile} (${sizeMb} MB)`)
