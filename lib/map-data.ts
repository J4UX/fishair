import { FISH_META, type FishKey } from "@/lib/fish-data"

export type WaterType = "lake" | "river" | "reservoir"

export type BiteTier = "excellent" | "good" | "moderate" | "poor"

export type RegionKey =
  | "dolnoslaskie"
  | "kujawskoPomorskie"
  | "lubelskie"
  | "lubuskie"
  | "lodzkie"
  | "malopolskie"
  | "mazowieckie"
  | "opolskie"
  | "podkarpackie"
  | "podlaskie"
  | "pomorskie"
  | "slaskie"
  | "swietokrzyskie"
  | "warminskoMazurskie"
  | "wielkopolskie"
  | "zachodniopomorskie"

export type TypeFilter = "all" | WaterType

export type RegionFilter = "all" | RegionKey

export type SpeciesFilter = "all" | FishKey

export type ConditionFilter = "all" | BiteTier

export interface MapFilterState {
  type: TypeFilter
  region: RegionFilter
  species: SpeciesFilter
  condition: ConditionFilter
}

export const DEFAULT_MAP_FILTERS: MapFilterState = {
  type: "all",
  region: "all",
  species: "all",
  condition: "all",
}

export interface WaterBody {
  id: string
  osmId: string
  name: string
  type: WaterType
  lat: number
  lon: number
  region: RegionKey
  biteChance: number
  species: FishKey[]
}

export type RawWaterBody = [string, WaterType, number, number, string]

export const REGION_CENTERS: Array<{
  key: RegionKey
  lat: number
  lon: number
}> = [
  { key: "dolnoslaskie", lat: 51.0, lon: 16.5 },
  { key: "kujawskoPomorskie", lat: 53.0, lon: 18.6 },
  { key: "lubelskie", lat: 51.2, lon: 23.0 },
  { key: "lubuskie", lat: 52.1, lon: 15.3 },
  { key: "lodzkie", lat: 51.6, lon: 19.3 },
  { key: "malopolskie", lat: 50.0, lon: 20.0 },
  { key: "mazowieckie", lat: 52.2, lon: 21.0 },
  { key: "opolskie", lat: 50.6, lon: 17.8 },
  { key: "podkarpackie", lat: 49.9, lon: 22.2 },
  { key: "podlaskie", lat: 53.3, lon: 22.6 },
  { key: "pomorskie", lat: 54.2, lon: 18.0 },
  { key: "slaskie", lat: 50.2, lon: 19.0 },
  { key: "swietokrzyskie", lat: 50.7, lon: 20.6 },
  { key: "warminskoMazurskie", lat: 53.8, lon: 21.0 },
  { key: "wielkopolskie", lat: 52.3, lon: 17.3 },
  { key: "zachodniopomorskie", lat: 53.6, lon: 15.5 },
]

export const REGION_KEYS = REGION_CENTERS.map((region) => region.key)

const SPECIES_BY_TYPE: Record<WaterType, FishKey[]> = {
  lake: ["pike", "perch", "pikeperch", "carp", "roach", "eel", "catfish"],
  river: ["pike", "perch", "pikeperch", "catfish", "brownTrout", "roach"],
  reservoir: ["pike", "pikeperch", "perch", "carp", "catfish", "roach"],
}

export function hashString(value: string): number {
  let hash = 2166136261

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }

  return hash >>> 0
}

export function resolveRegion(lat: number, lon: number): RegionKey {
  let nearest = REGION_CENTERS[0]
  let nearestDistance = Number.POSITIVE_INFINITY

  for (const region of REGION_CENTERS) {
    const distance =
      (region.lat - lat) * (region.lat - lat) +
      (region.lon - lon) * (region.lon - lon)

    if (distance < nearestDistance) {
      nearest = region
      nearestDistance = distance
    }
  }

  return nearest.key
}

export function getBiteTier(chance: number): BiteTier {
  if (chance >= 80) return "excellent"
  if (chance >= 60) return "good"
  if (chance >= 40) return "moderate"
  return "poor"
}

export function getBiteColorHex(tier: BiteTier): string {
  switch (tier) {
    case "excellent":
      return "#059669"
    case "good":
      return "#65a30d"
    case "moderate":
      return "#d97706"
    case "poor":
      return "#dc2626"
  }
}

export function getBiteBadgeVariant(
  tier: BiteTier
): "success" | "default" | "warning" | "destructive" {
  switch (tier) {
    case "excellent":
      return "success"
    case "good":
      return "default"
    case "moderate":
      return "warning"
    case "poor":
      return "destructive"
  }
}

export function getWaterbodyFocusZoom(waterbody: WaterBody): number {
  if (waterbody.type === "river") return 13.5
  if (waterbody.osmId.startsWith("relation/")) return 10.8
  return 13
}

export function enrichWaterBody(
  row: RawWaterBody,
  index: number
): WaterBody {
  const [name, type, lat, lon, osmId] = row
  const hash = hashString(name)
  const biteChance = 35 + (hash % 61)
  const pool = SPECIES_BY_TYPE[type]
  const speciesCount = 2 + (hash % 3)
  const species: FishKey[] = []

  for (let offset = 0; offset < speciesCount; offset += 1) {
    const key = pool[(hash + offset * 3) % pool.length]
    if (!species.includes(key)) species.push(key)
  }

  return {
    id: `wb-${index}`,
    osmId,
    name,
    type,
    lat,
    lon,
    region: resolveRegion(lat, lon),
    biteChance,
    species,
  }
}

export function getSpeciesLabel(
  key: FishKey,
  t: (key: string) => string
): string {
  const meta = FISH_META.find((fish) => fish.key === key)
  return meta ? t(`species.${key}`) : key
}
