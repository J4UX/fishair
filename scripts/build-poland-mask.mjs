#!/usr/bin/env node
/**
 * Build the world-minus-Poland mask used to dim everything outside Poland.
 *
 * Input: public/maps/poland.json (a FeatureCollection with one Polygon)
 * Output: public/maps/poland-mask.json
 */

import fs from "node:fs"
import path from "node:path"

const inputPath = path.resolve(process.cwd(), "public/maps/poland.json")
const outputPath = path.resolve(process.cwd(), "public/maps/poland-mask.json")

const poland = JSON.parse(fs.readFileSync(inputPath, "utf8"))
const feature = poland.features?.[0]

if (!feature || feature.geometry?.type !== "Polygon") {
  console.error("poland.json must contain a Polygon feature")
  process.exit(1)
}

const worldRing = [
  [-180, -85],
  [180, -85],
  [180, 85],
  [-180, 85],
  [-180, -85],
]

const mask = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { name: "Outside Poland" },
      geometry: {
        type: "Polygon",
        coordinates: [worldRing, ...feature.geometry.coordinates],
      },
    },
  ],
}

fs.writeFileSync(outputPath, JSON.stringify(mask))
console.log(`Wrote ${outputPath}`)
