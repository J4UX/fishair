export type FishKey =
  | "pike"
  | "perch"
  | "pikeperch"
  | "carp"
  | "brownTrout"
  | "catfish"
  | "roach"
  | "eel"

export type FishCategory = "predatory" | "cyprinid" | "salmonid" | "marine"

export type FishDifficulty = "easy" | "medium" | "hard" | "veryHard"

export interface FishContent {
  name: string
  overview: string
  habitat: string
  behavior: string
  fishing: string
  season: string
  diet: string
  avgSize: string
  maxWeight: string
  appearance: string
  spawning: string
  bestBait: string
  bestTime: string
  difficulty: FishDifficulty
}

export interface FishMeta {
  key: FishKey
  slug: string
  latinName: string
  category: FishCategory
}

export const FISH_META: FishMeta[] = [
  {
    key: "pike",
    slug: "pike",
    latinName: "Esox lucius",
    category: "predatory",
  },
  {
    key: "perch",
    slug: "perch",
    latinName: "Perca fluviatilis",
    category: "predatory",
  },
  {
    key: "pikeperch",
    slug: "pikeperch",
    latinName: "Sander lucioperca",
    category: "predatory",
  },
  {
    key: "carp",
    slug: "carp",
    latinName: "Cyprinus carpio",
    category: "cyprinid",
  },
  {
    key: "brownTrout",
    slug: "brown-trout",
    latinName: "Salmo trutta",
    category: "salmonid",
  },
  {
    key: "catfish",
    slug: "catfish",
    latinName: "Silurus glanis",
    category: "predatory",
  },
  {
    key: "roach",
    slug: "roach",
    latinName: "Rutilus rutilus",
    category: "cyprinid",
  },
  {
    key: "eel",
    slug: "eel",
    latinName: "Anguilla anguilla",
    category: "predatory",
  },
]

export const FISH_CATEGORIES: FishCategory[] = [
  "predatory",
  "cyprinid",
  "salmonid",
  "marine",
]

export function getFishBySlug(slug: string): FishMeta | undefined {
  return FISH_META.find((fish) => fish.slug === slug)
}
