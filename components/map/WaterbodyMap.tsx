"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Map, {
  AttributionControl,
  Layer,
  NavigationControl,
  Source,
  type MapLayerMouseEvent,
  type MapRef,
} from "react-map-gl/maplibre"
import type {
  Map as MaplibreMap,
  MapGeoJSONFeature,
  Point as MaplibrePoint,
} from "maplibre-gl"
import type {
  FeatureCollection,
  Geometry,
  LineString,
  MultiLineString,
  MultiPolygon,
  Polygon,
  Position,
} from "geojson"
import { useTranslations } from "next-intl"
import "maplibre-gl/dist/maplibre-gl.css"

import type { WaterBody } from "@/lib/map-data"
import { getBiteColorHex, getBiteTier } from "@/lib/map-data"

const MAP_STYLE =
  "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"

const INITIAL_VIEW_STATE = {
  longitude: 19.1451,
  latitude: 51.9194,
  zoom: 6,
}

const WATER_COLOR = "#0077FF"

export interface MapFocus {
  lat: number
  lon: number
  zoom?: number
  nonce: number
}

interface WaterbodyMapProps {
  waterbodies: WaterBody[]
  selectedId: string | null
  focus: MapFocus | null
  onSelect: (waterbody: WaterBody) => void
  onClearSelection: () => void
}

interface WaterbodyHit {
  waterbody: WaterBody
  geometry: Polygon
}

interface HoveredWaterbody {
  waterbody: WaterBody
  x: number
  y: number
}

type Ring = Position[]

function pointInRing(point: [number, number], ring: Ring): boolean {
  const [x, y] = point
  let inside = false

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]

    if (
      yi > y !== yj > y &&
      x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
    ) {
      inside = !inside
    }
  }

  return inside
}

function polygonContains(point: [number, number], polygon: Ring[]): boolean {
  const [outer, ...holes] = polygon
  if (!outer || !pointInRing(point, outer)) return false
  return !holes.some((hole) => pointInRing(point, hole))
}

function getContainingPolygon(
  geometry: Geometry,
  point: [number, number]
): Ring[] | null {
  if (geometry.type === "Polygon") {
    return polygonContains(point, geometry.coordinates)
      ? geometry.coordinates
      : null
  }

  if (geometry.type === "MultiPolygon") {
    for (const polygon of geometry.coordinates) {
      if (polygonContains(point, polygon)) return polygon
    }
  }

  return null
}

function ringBounds(ring: Ring) {
  let minLon = Number.POSITIVE_INFINITY
  let minLat = Number.POSITIVE_INFINITY
  let maxLon = Number.NEGATIVE_INFINITY
  let maxLat = Number.NEGATIVE_INFINITY

  for (const [lon, lat] of ring) {
    if (lon < minLon) minLon = lon
    if (lon > maxLon) maxLon = lon
    if (lat < minLat) minLat = lat
    if (lat > maxLat) maxLat = lat
  }

  return { minLon, minLat, maxLon, maxLat }
}

function walkCoordinates(
  coordinates: unknown,
  visit: (lon: number, lat: number) => void
) {
  if (!Array.isArray(coordinates)) return

  if (typeof coordinates[0] === "number") {
    const [lon, lat] = coordinates as [number, number]
    if (typeof lon === "number" && typeof lat === "number") visit(lon, lat)
    return
  }

  for (const child of coordinates) walkCoordinates(child, visit)
}

function geometryBounds(
  geometry: Geometry
): [[number, number], [number, number]] | null {
  if (geometry.type === "GeometryCollection") {
    let collectionBounds: [[number, number], [number, number]] | null = null

    for (const child of geometry.geometries) {
      const childBounds = geometryBounds(child)
      if (!childBounds) continue

      collectionBounds = collectionBounds
        ? [
            [
              Math.min(collectionBounds[0][0], childBounds[0][0]),
              Math.min(collectionBounds[0][1], childBounds[0][1]),
            ],
            [
              Math.max(collectionBounds[1][0], childBounds[1][0]),
              Math.max(collectionBounds[1][1], childBounds[1][1]),
            ],
          ]
        : childBounds
    }

    return collectionBounds
  }

  let minLon = Number.POSITIVE_INFINITY
  let minLat = Number.POSITIVE_INFINITY
  let maxLon = Number.NEGATIVE_INFINITY
  let maxLat = Number.NEGATIVE_INFINITY

  walkCoordinates(geometry.coordinates, (lon, lat) => {
    if (lon < minLon) minLon = lon
    if (lon > maxLon) maxLon = lon
    if (lat < minLat) minLat = lat
    if (lat > maxLat) maxLat = lat
  })

  if (
    !Number.isFinite(minLon) ||
    !Number.isFinite(minLat) ||
    !Number.isFinite(maxLon) ||
    !Number.isFinite(maxLat)
  ) {
    return null
  }

  return [
    [minLon, minLat],
    [maxLon, maxLat],
  ]
}

function ringArea(ring: Ring): number {
  let area = 0

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    area += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]
  }

  return Math.abs(area / 2)
}

function geometryArea(geometry: Polygon | MultiPolygon): number {
  if (geometry.type === "Polygon") {
    return ringArea(geometry.coordinates[0] ?? [])
  }

  return geometry.coordinates.reduce(
    (total, polygon) => total + ringArea(polygon[0] ?? []),
    0
  )
}

function lineLength(coordinates: Position[]): number {
  let length = 0

  for (let i = 1; i < coordinates.length; i += 1) {
    const [x1, y1] = coordinates[i - 1]
    const [x2, y2] = coordinates[i]
    length += Math.hypot(x2 - x1, y2 - y1)
  }

  return length
}

function geometryLength(geometry: LineString | MultiLineString): number {
  if (geometry.type === "LineString") {
    return lineLength(geometry.coordinates)
  }

  return geometry.coordinates.reduce(
    (total, line) => total + lineLength(line),
    0
  )
}

async function fetchFullGeometry(osmId: string): Promise<Geometry | null> {
  try {
    const response = await fetch(
      `/api/osm-geometry?osmId=${encodeURIComponent(osmId)}`
    )
    if (!response.ok) return null

    const data = (await response.json()) as FeatureCollection
    let bestPolygon: Polygon | MultiPolygon | null = null
    let bestArea = 0
    let bestLine: LineString | MultiLineString | null = null
    let bestLength = 0

    for (const feature of data.features) {
      const geometry = feature.geometry
      if (!geometry) continue

      if (geometry.type === "Polygon" || geometry.type === "MultiPolygon") {
        const area = geometryArea(geometry)
        if (area > bestArea) {
          bestArea = area
          bestPolygon = geometry
        }
      } else if (
        geometry.type === "LineString" ||
        geometry.type === "MultiLineString"
      ) {
        const length = geometryLength(geometry)
        if (length > bestLength) {
          bestLength = length
          bestLine = geometry
        }
      }
    }

    return bestPolygon ?? bestLine
  } catch {
    return null
  }
}

export function WaterbodyMap({
  waterbodies,
  selectedId,
  focus,
  onSelect,
  onClearSelection,
}: WaterbodyMapProps) {
  const t = useTranslations("mapa")
  const mapRef = useRef<MapRef>(null)
  const geometryCache = useRef(new globalThis.Map<string, Geometry>())
  const activeSelectionRef = useRef<string | null>(null)
  const pendingSelectionRef = useRef<{
    id: string
    geometry: Polygon
  } | null>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [hovered, setHovered] = useState<HoveredWaterbody | null>(null)
  const [selectedPolygon, setSelectedPolygon] = useState<{
    id: string
    geometry: Geometry
    color: string
  } | null>(null)

  const handleLoad = useCallback((event: { target: MaplibreMap }) => {
    const map = event.target

    // Match the polandmaptest water styling: vivid blue polygons and
    // rivers painted directly onto CARTO's own layers. Targeting the
    // basemap's layer ids (not its source id) keeps this working when
    // CARTO renames its underlying vector source.
    if (map.getLayer("water")) {
      map.setPaintProperty("water", "fill-color", WATER_COLOR)
      map.setPaintProperty("water", "fill-opacity", 0.8)
    }

    if (map.getLayer("water_shadow")) {
      map.setLayoutProperty("water_shadow", "visibility", "none")
    }

    if (map.getLayer("waterway")) {
      map.setPaintProperty("waterway", "line-color", WATER_COLOR)
      map.setPaintProperty("waterway", "line-opacity", 0.8)
      map.setPaintProperty("waterway", "line-width", 1.5)
    }

    setMapLoaded(true)
  }, [])

  useEffect(() => {
    if (!mapLoaded || !focus) return

    const map = mapRef.current?.getMap()
    if (!map) return

    map.flyTo({
      center: [focus.lon, focus.lat],
      zoom: focus.zoom ?? 11,
      duration: 1100,
    })
  }, [focus, mapLoaded])

  const fitToGeometry = useCallback(
    (map: MaplibreMap, geometry: Geometry) => {
      const bounds = geometryBounds(geometry)
      if (!bounds) return

      const width = window.innerWidth
      const height = window.innerHeight
      const isDesktop = width >= 1024

      map.fitBounds(bounds, {
        padding: isDesktop
          ? { top: 80, bottom: 80, left: 380, right: 380 }
          : {
              top: 90,
              bottom: Math.round(height * 0.55),
              left: 24,
              right: 24,
            },
        maxZoom: 15,
        duration: 900,
      })
    },
    []
  )

  useEffect(() => {
    activeSelectionRef.current = selectedId

    if (!selectedId) {
      setSelectedPolygon(null)
      return
    }

    if (!mapLoaded) return

    const map = mapRef.current?.getMap()
    if (!map) return

    const waterbody = waterbodies.find((item) => item.id === selectedId)
    if (!waterbody) {
      setSelectedPolygon(null)
      return
    }

    const color = getBiteColorHex(getBiteTier(waterbody.biteChance))
    const osmId = waterbody.osmId
    const cached = osmId ? geometryCache.current.get(osmId) : undefined
    const pending = pendingSelectionRef.current
    const initialGeometry =
      cached ??
      (pending?.id === selectedId ? pending.geometry : undefined)

    pendingSelectionRef.current = null

    if (initialGeometry) {
      setSelectedPolygon({
        id: selectedId,
        geometry: initialGeometry,
        color,
      })
      fitToGeometry(map, initialGeometry)
    }

    if (cached || !osmId) return

    // CARTO's vector tiles are clipped at tile boundaries, so a click only
    // gives us a fragment of the lake. Fetch the full OSM geometry and
    // replace the fragment once it arrives.
    fetchFullGeometry(osmId).then((geometry) => {
      if (!geometry || activeSelectionRef.current !== selectedId) return
      geometryCache.current.set(osmId, geometry)
      setSelectedPolygon({ id: selectedId, geometry, color })
      fitToGeometry(map, geometry)
    })
  }, [selectedId, waterbodies, mapLoaded, fitToGeometry])

  const resolveWaterbody = useCallback(
    (map: MaplibreMap, point: MaplibrePoint): WaterbodyHit | null => {
      if (!map.getLayer("water")) return null

      const features = map.queryRenderedFeatures(point, { layers: ["water"] })
      if (features.length === 0) return null

      const cursor = map.unproject(point)
      const cursorPoint: [number, number] = [cursor.lng, cursor.lat]

      for (const feature of features as MapGeoJSONFeature[]) {
        const geometry = feature.geometry
        if (geometry.type !== "Polygon" && geometry.type !== "MultiPolygon") {
          continue
        }

        const polygon = getContainingPolygon(geometry, cursorPoint)
        if (!polygon) continue

        const bounds = ringBounds(polygon[0])
        let best: { waterbody: WaterBody; score: number } | null = null

        for (const waterbody of waterbodies) {
          if (
            waterbody.lon < bounds.minLon ||
            waterbody.lon > bounds.maxLon ||
            waterbody.lat < bounds.minLat ||
            waterbody.lat > bounds.maxLat
          ) {
            continue
          }

          const projected = map.project([waterbody.lon, waterbody.lat])
          const dx = projected.x - point.x
          const dy = projected.y - point.y
          const distance = dx * dx + dy * dy
          const inside = polygonContains(
            [waterbody.lon, waterbody.lat],
            polygon
          )

          // Prefer a waterbody whose point is inside the hovered polygon.
          // Some irregular lakes have their OSM centroid just outside the
          // generalized tile polygon, so fall back to the nearest point in
          // the polygon's bounding box.
          const score = inside ? distance : distance + 1e9

          if (!best || score < best.score) {
            best = { waterbody, score }
          }
        }

        if (best) {
          return {
            waterbody: best.waterbody,
            geometry: { type: "Polygon", coordinates: polygon },
          }
        }
      }

      return null
    },
    [waterbodies]
  )

  const handleClick = useCallback(
    (event: MapLayerMouseEvent) => {
      const map = mapRef.current?.getMap()
      if (!map) return

      const hit = resolveWaterbody(map, event.point)
      if (!hit) {
        activeSelectionRef.current = null
        pendingSelectionRef.current = null
        setSelectedPolygon(null)
        setHovered(null)
        onClearSelection()
        return
      }

      setHovered(null)
      pendingSelectionRef.current = {
        id: hit.waterbody.id,
        geometry: hit.geometry,
      }
      onSelect(hit.waterbody)
    },
    [onClearSelection, onSelect, resolveWaterbody]
  )

  const handleMouseMove = useCallback(
    (event: MapLayerMouseEvent) => {
      const map = mapRef.current?.getMap()
      if (!map) return

      const hit = resolveWaterbody(map, event.point)

      if (hit) {
        setHovered({
          waterbody: hit.waterbody,
          x: event.point.x,
          y: event.point.y,
        })
        map.getCanvas().style.cursor = "pointer"
      } else {
        setHovered(null)
        map.getCanvas().style.cursor = ""
      }
    },
    [resolveWaterbody]
  )

  const handleMouseLeave = useCallback(() => {
    setHovered(null)
    const map = mapRef.current?.getMap()
    if (map) map.getCanvas().style.cursor = ""
  }, [])

  const handleMoveStart = useCallback(() => {
    setHovered(null)
    const map = mapRef.current?.getMap()
    if (map) map.getCanvas().style.cursor = ""
  }, [])

  return (
    <div className="relative h-full w-full overflow-hidden bg-secondary/40">
      <Map
        ref={mapRef}
        initialViewState={INITIAL_VIEW_STATE}
        mapStyle={MAP_STYLE}
        style={{ width: "100%", height: "100%" }}
        attributionControl={false}
        onLoad={handleLoad}
        onClick={handleClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onMoveStart={handleMoveStart}
      >
        <Source id="poland-outline" type="geojson" data="/maps/poland.json">
          <Layer
            id="poland-outline-line"
            type="line"
            paint={{
              "line-color": "#15566a",
              "line-width": 1.2,
              "line-opacity": 0.5,
            }}
          />
        </Source>

        {selectedPolygon ? (
          selectedPolygon.geometry.type === "LineString" ||
          selectedPolygon.geometry.type === "MultiLineString" ? (
            <Source
              id="selected-waterbody-line-source"
              type="geojson"
              data={selectedPolygon.geometry}
            >
              <Layer
                id="selected-waterbody-line-casing"
                type="line"
                paint={{
                  "line-color": "#ffffff",
                  "line-width": 6,
                  "line-opacity": 0.9,
                }}
              />
              <Layer
                id="selected-waterbody-line"
                type="line"
                paint={{
                  "line-color": selectedPolygon.color,
                  "line-width": 4,
                  "line-opacity": 0.95,
                }}
              />
            </Source>
          ) : (
            <Source
              id="selected-waterbody"
              type="geojson"
              data={selectedPolygon.geometry}
            >
              <Layer
                id="selected-waterbody-fill"
                type="fill"
                paint={{
                  "fill-color": selectedPolygon.color,
                  "fill-opacity": 0.9,
                }}
              />
              <Layer
                id="selected-waterbody-outline"
                type="line"
                paint={{
                  "line-color": "#ffffff",
                  "line-width": 1.5,
                  "line-opacity": 0.9,
                }}
              />
            </Source>
          )
        ) : null}

        <NavigationControl position="bottom-right" showCompass={false} />
        <AttributionControl compact position="bottom-right" />
      </Map>

      {hovered ? (
        <div
          className="pointer-events-none absolute z-20 grid -translate-x-1/2 -translate-y-[calc(100%+14px)] gap-0.5 rounded-lg border border-border bg-popover px-3 py-2 shadow-lg"
          style={{ left: hovered.x, top: hovered.y }}
        >
          <span className="max-w-56 truncate text-xs font-medium">
            {hovered.waterbody.name}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {t(`legend.${hovered.waterbody.type}`)} ·{" "}
            {hovered.waterbody.biteChance}%
          </span>
          <span className="text-[10px] text-muted-foreground/75">
            {t("map.clickForDetails")}
          </span>
        </div>
      ) : null}
    </div>
  )
}
