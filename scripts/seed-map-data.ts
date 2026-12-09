/**
 * Seed the CMS with demo fish species, PZW zones and fishing spots.
 *
 * The map page itself reads the generated public index in
 * public/data/waterbodies.json, so it works without a database.
 * Run this script when you want matching demo records in Payload:
 *
 *   npm run seed:map
 */

import { getPayload } from "payload"
import config from "../payload.config"

const fishSpecies = [
  {
    key: "pike",
    name: { pl: "Szczupak", en: "Pike" },
    latinName: "Esox lucius",
    category: "predatory" as const,
    difficulty: "medium" as const,
  },
  {
    key: "perch",
    name: { pl: "Okoń", en: "Perch" },
    latinName: "Perca fluviatilis",
    category: "predatory" as const,
    difficulty: "easy" as const,
  },
  {
    key: "pikeperch",
    name: { pl: "Sandacz", en: "Pikeperch" },
    latinName: "Sander lucioperca",
    category: "predatory" as const,
    difficulty: "hard" as const,
  },
  {
    key: "carp",
    name: { pl: "Karp", en: "Carp" },
    latinName: "Cyprinus carpio",
    category: "cyprinid" as const,
    difficulty: "hard" as const,
  },
  {
    key: "brownTrout",
    name: { pl: "Pstrąg potokowy", en: "Brown Trout" },
    latinName: "Salmo trutta",
    category: "salmonid" as const,
    difficulty: "hard" as const,
  },
  {
    key: "catfish",
    name: { pl: "Sum", en: "Wels Catfish" },
    latinName: "Silurus glanis",
    category: "predatory" as const,
    difficulty: "very_hard" as const,
  },
  {
    key: "roach",
    name: { pl: "Płoć", en: "Roach" },
    latinName: "Rutilus rutilus",
    category: "cyprinid" as const,
    difficulty: "easy" as const,
  },
  {
    key: "eel",
    name: { pl: "Węgorz", en: "Eel" },
    latinName: "Anguilla anguilla",
    category: "predatory" as const,
    difficulty: "medium" as const,
  },
]

const pzwZones = [
  {
    name: "Okręg PZW Warmińsko-Mazurski",
    region: "Warmińsko-Mazurskie",
    permitsRequired: {
      pl: "Zezwolenie PZW Okręg Warmińsko-Mazurski, wody nizinne",
      en: "PZW Warmian-Masurian District permit, lowland waters",
    },
  },
  {
    name: "Okręg PZW Mazowiecki",
    region: "Mazowieckie",
    permitsRequired: {
      pl: "Zezwolenie PZW Okręg Mazowiecki, wody nizinne",
      en: "PZW Masovian District permit, lowland waters",
    },
  },
  {
    name: "Okręg PZW Dolnośląski",
    region: "Dolnośląskie",
    permitsRequired: {
      pl: "Zezwolenie PZW Okręg Dolnośląski, wody nizinne",
      en: "PZW Lower Silesian District permit, lowland waters",
    },
  },
]

const fishingSpots = [
  {
    name: { pl: "Jezioro Śniardwy", en: "Lake Śniardwy" },
    type: "lake" as const,
    region: "Warmińsko-Mazurskie",
    lat: 53.7568,
    lon: 21.7206,
    biteChance: 87,
    waterTemp: 18,
    airTemp: 22,
    pressure: 1013,
    windSpeed: 12,
    bestHours: "05:00-09:00",
    species: ["pike", "perch", "pikeperch", "eel"],
  },
  {
    name: { pl: "Jezioro Mamry", en: "Lake Mamry" },
    type: "lake" as const,
    region: "Warmińsko-Mazurskie",
    lat: 54.1182,
    lon: 21.7006,
    biteChance: 75,
    waterTemp: 17,
    airTemp: 21,
    pressure: 1015,
    windSpeed: 15,
    bestHours: "06:00-10:00",
    species: ["pike", "perch", "pikeperch", "roach"],
  },
  {
    name: { pl: "Wisła, Warszawa", en: "Vistula, Warsaw" },
    type: "river" as const,
    region: "Mazowieckie",
    lat: 52.2297,
    lon: 21.0122,
    biteChance: 62,
    waterTemp: 16,
    airTemp: 23,
    pressure: 1012,
    windSpeed: 8,
    bestHours: "04:00-08:00",
    species: ["catfish", "pikeperch", "pike", "roach"],
  },
  {
    name: { pl: "Jezioro Wigry", en: "Lake Wigry" },
    type: "lake" as const,
    region: "Podlaskie",
    lat: 54.0348,
    lon: 23.0926,
    biteChance: 91,
    waterTemp: 16,
    airTemp: 20,
    pressure: 1014,
    windSpeed: 10,
    bestHours: "05:00-08:00",
    species: ["pike", "perch", "pikeperch", "eel"],
  },
  {
    name: { pl: "Odra, Wrocław", en: "Oder, Wrocław" },
    type: "river" as const,
    region: "Dolnośląskie",
    lat: 51.1079,
    lon: 17.0385,
    biteChance: 58,
    waterTemp: 15,
    airTemp: 19,
    pressure: 1016,
    windSpeed: 14,
    bestHours: "06:00-10:00",
    species: ["pikeperch", "catfish", "pike", "brownTrout"],
  },
  {
    name: { pl: "Zalew Soliński", en: "Solina Reservoir" },
    type: "reservoir" as const,
    region: "Podkarpackie",
    lat: 49.3723,
    lon: 22.4474,
    biteChance: 82,
    waterTemp: 19,
    airTemp: 24,
    pressure: 1011,
    windSpeed: 7,
    bestHours: "05:00-09:00",
    species: ["pikeperch", "pike", "perch", "carp"],
  },
  {
    name: { pl: "Jezioro Łebsko", en: "Lake Łebsko" },
    type: "lake" as const,
    region: "Pomorskie",
    lat: 54.71,
    lon: 17.4103,
    biteChance: 70,
    waterTemp: 17,
    airTemp: 20,
    pressure: 1013,
    windSpeed: 18,
    bestHours: "04:00-08:00",
    species: ["pike", "perch", "eel", "roach"],
  },
  {
    name: { pl: "Warta, Poznań", en: "Warta, Poznań" },
    type: "river" as const,
    region: "Wielkopolskie",
    lat: 52.4064,
    lon: 16.9252,
    biteChance: 55,
    waterTemp: 14,
    airTemp: 18,
    pressure: 1017,
    windSpeed: 11,
    bestHours: "07:00-11:00",
    species: ["pike", "pikeperch", "catfish", "roach"],
  },
]

async function upsertFishSpecies(payload: Awaited<ReturnType<typeof getPayload>>) {
  const ids = new Map<string, string>()

  for (const fish of fishSpecies) {
    const existing = await payload.find({
      collection: "fish-species",
      where: { latinName: { equals: fish.latinName } },
      limit: 1,
    })

    if (existing.totalDocs > 0) {
      ids.set(fish.key, String(existing.docs[0].id))
      continue
    }

    const created = await payload.create({
      collection: "fish-species",
      locale: "pl",
      data: {
        name: fish.name.pl,
        latinName: fish.latinName,
        category: fish.category,
        difficulty: fish.difficulty,
        _status: "published",
      },
    })

    await payload.update({
      collection: "fish-species",
      id: created.id,
      locale: "en",
      data: { name: fish.name.en },
    })

    ids.set(fish.key, String(created.id))
  }

  return ids
}

async function upsertZones(payload: Awaited<ReturnType<typeof getPayload>>) {
  const ids = new Map<string, string>()

  for (const zone of pzwZones) {
    const existing = await payload.find({
      collection: "pzw-zones",
      where: { name: { equals: zone.name } },
      limit: 1,
    })

    if (existing.totalDocs > 0) {
      ids.set(zone.region, String(existing.docs[0].id))
      continue
    }

    const created = await payload.create({
      collection: "pzw-zones",
      locale: "pl",
      data: {
        name: zone.name,
        region: zone.region,
        permitsRequired: zone.permitsRequired.pl,
      },
    })

    await payload.update({
      collection: "pzw-zones",
      id: created.id,
      locale: "en",
      data: { permitsRequired: zone.permitsRequired.en },
    })

    ids.set(zone.region, String(created.id))
  }

  return ids
}

async function seed() {
  const payload = await getPayload({ config })
  const fishIds = await upsertFishSpecies(payload)
  const zoneIds = await upsertZones(payload)

  let createdSpots = 0
  let skippedSpots = 0

  for (const spot of fishingSpots) {
    const existing = await payload.find({
      collection: "fishing-spots",
      where: { "coordinates.latitude": { equals: spot.lat } },
      limit: 1,
    })

    if (existing.totalDocs > 0) {
      skippedSpots += 1
      continue
    }

    const created = await payload.create({
      collection: "fishing-spots",
      locale: "pl",
      data: {
        name: spot.name.pl,
        waterBodyType: spot.type,
        region: spot.region,
        coordinates: { latitude: spot.lat, longitude: spot.lon },
        biteChance: spot.biteChance,
        environmentalData: {
          waterTemp: spot.waterTemp,
          airTemp: spot.airTemp,
          pressure: spot.pressure,
          windSpeed: spot.windSpeed,
          bestHours: spot.bestHours,
        },
        species: spot.species
          .map((key) => fishIds.get(key))
          .filter((id): id is string => Boolean(id)),
        pzwZone: zoneIds.get(spot.region) ?? zoneIds.get("Mazowieckie"),
        _status: "published",
      },
    })

    await payload.update({
      collection: "fishing-spots",
      id: created.id,
      locale: "en",
      data: { name: spot.name.en },
    })

    createdSpots += 1
  }

  console.log(
    `Seed complete. Fish species: ${fishSpecies.length}, zones: ${pzwZones.length}, new spots: ${createdSpots}, existing spots: ${skippedSpots}.`
  )
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
