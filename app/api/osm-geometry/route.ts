import { NextResponse } from "next/server"
import osmtogeojson from "osmtogeojson"

const OSM_ID_PATTERN = /^(node|way|relation)\/\d+$/

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const osmId = searchParams.get("osmId")

  if (!osmId || !OSM_ID_PATTERN.test(osmId)) {
    return NextResponse.json({ error: "Invalid osmId" }, { status: 400 })
  }

  const [type, id] = osmId.split("/")
  const response = await fetch(
    `https://api.openstreetmap.org/api/0.6/${type}/${id}/full.json`,
    {
      headers: {
        "User-Agent": "FISH.AIR/0.1 (https://fishair.pl; kontakt@fishair.pl)",
        Accept: "application/json",
      },
      next: { revalidate: 86400 },
    }
  )

  if (!response.ok) {
    return NextResponse.json(
      { error: "Could not load OSM geometry" },
      { status: 502 }
    )
  }

  const data = await response.json()
  const geojson = osmtogeojson(data)

  return NextResponse.json(geojson, {
    headers: { "Cache-Control": "public, max-age=86400, s-maxage=86400" },
  })
}
