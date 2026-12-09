"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Map, {
  AttributionControl,
  Layer,
  Marker,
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
  Feature,
  FeatureCollection,
  Geometry,
  LineString,
  MultiLineString,
  MultiPolygon,
  Polygon,
  Position,
} from "geojson"
import { useTranslations } from "next-intl"
import { LocateFixed, Loader2 } from "lucide-react"
import "maplibre-gl/dist/maplibre-gl.css"

import { Button } from "@/components/ui/button"
import type { WaterBody } from "@/lib/map-data"
import { getBiteColorHex, getBiteTier } from "@/lib/map-data"

const MAP_STYLE =
  "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"

const INITIAL_VIEW_STATE = {
  longitude: 19.1451,
  latitude: 51.9194,
  zoom: 6,
}

const WATER_FILL = "#8ed0ee"
const WATER_OUTLINE = "#0b6fa4"
const WATERBODY_CELL_SIZE = 0.05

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
  geometry: Geometry
}

interface UserLocation {
  lat: number
  lon: number
  accuracy: number
}

interface HoveredWaterbody {
  waterbody: WaterBody
  x: number
  y: number
}

type Ring = Position[]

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

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/^jezioro\s+/, "")
    .replace(/\s+/g, " ")
    .trim()
}

function createAccuracyPolygon(
  lon: number,
  lat: number,
  accuracyMeters: number
): Feature<Polygon> {
  const radius = Math.min(Math.max(accuracyMeters, 25), 5000)
  const earthRadius = 6378137
  const distance = radius / earthRadius
  const latRad = (lat * Math.PI) / 180
  const lonRad = (lon * Math.PI) / 180
  const steps = 64
  const coordinates: Position[] = []

  for (let index = 0; index <= steps; index += 1) {
    const bearing = (index / steps) * Math.PI * 2
    const lat2 = Math.asin(
      Math.sin(latRad) * Math.cos(distance) +
        Math.cos(latRad) * Math.sin(distance) * Math.cos(bearing)
    )
    const lon2 =
      lonRad +
      Math.atan2(
        Math.sin(bearing) * Math.sin(distance) * Math.cos(latRad),
        Math.cos(distance) - Math.sin(latRad) * Math.sin(lat2)
      )

    coordinates.push([(lon2 * 180) / Math.PI, (lat2 * 180) / Math.PI])
  }

  return {
    type: "Feature",
    properties: {},
    geometry: { type: "Polygon", coordinates: [coordinates] },
  }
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
    geometry: Geometry
  } | null>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [hovered, setHovered] = useState<HoveredWaterbody | null>(null)
  const [selectedPolygon, setSelectedPolygon] = useState<{
    id: string
    geometry: Geometry
    color: string
  } | null>(null)
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState<
    "denied" | "unavailable" | null
  >(null)
  const errorTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const nameLookup = useMemo(() => {
    const lookup = new globalThis.Map<string, WaterBody[]>()
    const add = (key: string, waterbody: WaterBody) => {
      if (!key) return
      const existing = lookup.get(key)
      if (existing) {
        existing.push(waterbody)
      } else {
        lookup.set(key, [waterbody])
      }
    }

    for (const waterbody of waterbodies) {
      add(waterbody.name.toLowerCase(), waterbody)
      add(normalizeName(waterbody.name), waterbody)
    }

    return lookup
  }, [waterbodies])

  const waterbodyGrid = useMemo(() => {
    const grid = new globalThis.Map<string, WaterBody[]>()

    for (const waterbody of waterbodies) {
      const key = `${Math.floor(
        waterbody.lat / WATERBODY_CELL_SIZE
      )}:${Math.floor(waterbody.lon / WATERBODY_CELL_SIZE)}`
      const bucket = grid.get(key)
      if (bucket) {
        bucket.push(waterbody)
      } else {
        grid.set(key, [waterbody])
      }
    }

    return grid
  }, [waterbodies])

  const getNearbyWaterbodies = useCallback(
    (lat: number, lon: number, radius: number) => {
      const cellRadius = Math.ceil(radius / WATERBODY_CELL_SIZE)
      const centerLat = Math.floor(lat / WATERBODY_CELL_SIZE)
      const centerLon = Math.floor(lon / WATERBODY_CELL_SIZE)
      const candidates: WaterBody[] = []

      for (let dy = -cellRadius; dy <= cellRadius; dy += 1) {
        for (let dx = -cellRadius; dx <= cellRadius; dx += 1) {
          const bucket = waterbodyGrid.get(
            `${centerLat + dy}:${centerLon + dx}`
          )
          if (bucket) candidates.push(...bucket)
        }
      }

      return candidates
    },
    [waterbodyGrid]
  )

  useEffect(
    () => () => {
      if (errorTimer.current) clearTimeout(errorTimer.current)
    },
    []
  )

  const handleLoad = useCallback((event: { target: MaplibreMap }) => {
    const map = event.target

    if (map.getLayer("water")) {
      map.setPaintProperty("water", "fill-color", WATER_FILL)
      map.setPaintProperty("water", "fill-opacity", 0.62)
    }

    if (map.getLayer("water_shadow")) {
      map.setLayoutProperty("water_shadow", "visibility", "none")
    }

    if (map.getLayer("waterway")) {
      map.setPaintProperty("waterway", "line-color", WATER_OUTLINE)
      map.setPaintProperty("waterway", "line-opacity", 0.9)
      map.setPaintProperty("waterway", "line-width", 1.4)
    }

    const styleWater = map
      .getStyle()
      .layers?.find((layer) => layer.id === "water") as
      | { source?: string; "source-layer"?: string }
      | undefined

    if (
      styleWater?.source &&
      styleWater["source-layer"] &&
      !map.getLayer("water-outline")
    ) {
      const firstSymbol = map
        .getStyle()
        .layers?.find((layer) => layer.type === "symbol")?.id

      map.addLayer(
        {
          id: "water-outline",
          type: "line",
          source: styleWater.source,
          "source-layer": styleWater["source-layer"],
          filter: ["==", ["geometry-type"], "Polygon"],
          paint: {
            "line-color": WATER_OUTLINE,
            "line-width": [
              "interpolate",
              ["linear"],
              ["zoom"],
              5,
              0.4,
              9,
              0.9,
              13,
              1.5,
              16,
              2.2,
            ],
            "line-opacity": 0.9,
          },
        },
        firstSymbol
      )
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
    let cancelled = false

    const applySelection = () => {
      if (cancelled) return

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
        if (
          cancelled ||
          !geometry ||
          activeSelectionRef.current !== selectedId
        ) {
          return
        }
        geometryCache.current.set(osmId, geometry)
        setSelectedPolygon({ id: selectedId, geometry, color })
        fitToGeometry(map, geometry)
      })
    }

    queueMicrotask(applySelection)

    return () => {
      cancelled = true
    }
  }, [selectedId, waterbodies, mapLoaded, fitToGeometry])

  const resolveWaterbody = useCallback(
    (
      map: MaplibreMap,
      point: MaplibrePoint,
      mode: "hover" | "click" = "click"
    ): WaterbodyHit | null => {
      if (!map.getLayer("water")) return null

      const features = map.queryRenderedFeatures(point, { layers: ["water"] })
      if (features.length === 0) return null

      const featureGeometry = features
        .map((feature) => feature.geometry as Geometry)
        .find(
          (geometry): geometry is Polygon | MultiPolygon =>
            geometry.type === "Polygon" ||
            geometry.type === "MultiPolygon"
        )

      if (!featureGeometry) return null

      const cursor = map.unproject(point)
      let best: {
        waterbody: WaterBody
        geometry: Geometry
        distance: number
      } | null = null

      for (const feature of features as MapGeoJSONFeature[]) {
        const geometry = feature.geometry as Geometry
        if (
          geometry.type !== "Polygon" &&
          geometry.type !== "MultiPolygon"
        ) {
          continue
        }

        const properties = feature.properties ?? {}
        const names = [
          properties.name,
          properties["name:pl"],
          properties["name:en"],
        ].filter(
          (value): value is string =>
            typeof value === "string" && value.length > 0
        )

        for (const name of names) {
          const candidates =
            nameLookup.get(name.toLowerCase()) ??
            nameLookup.get(normalizeName(name))
          if (!candidates) continue

          for (const waterbody of candidates) {
            const dx =
              (waterbody.lon - cursor.lng) *
              Math.cos((cursor.lat * Math.PI) / 180)
            const dy = waterbody.lat - cursor.lat
            const distance = dx * dx + dy * dy

            if (!best || distance < best.distance) {
              best = { waterbody, geometry, distance }
            }
          }
        }
      }

      if (!best && mode === "click") {
        const inPoland =
          cursor.lat >= 49 &&
          cursor.lat <= 54.9 &&
          cursor.lng >= 14.1 &&
          cursor.lng <= 24.2

        if (inPoland) {
          // CARTO drops water names at overview zooms, so fall back to the
          // nearest indexed waterbody around the click point.
          const zoom = map.getZoom()
          const radius = zoom < 8 ? 1.2 : zoom < 11 ? 0.25 : 0.08
          const candidates = getNearbyWaterbodies(
            cursor.lat,
            cursor.lng,
            radius
          )

          for (const waterbody of candidates) {
            const dx =
              (waterbody.lon - cursor.lng) *
              Math.cos((cursor.lat * Math.PI) / 180)
            const dy = waterbody.lat - cursor.lat
            const distance = dx * dx + dy * dy

            if (!best || distance < best.distance) {
              best = { waterbody, geometry: featureGeometry, distance }
            }
          }
        }
      }

      if (!best) return null

      return {
        waterbody: best.waterbody,
        geometry: best.geometry,
      }
    },
    [getNearbyWaterbodies, nameLookup]
  )

  const handleClick = useCallback(
    (event: MapLayerMouseEvent) => {
      const map = mapRef.current?.getMap()
      if (!map) return

      const hit = resolveWaterbody(map, event.point, "click")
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

      const hit = resolveWaterbody(map, event.point, "hover")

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

  const handleLocate = useCallback(() => {
    const map = mapRef.current?.getMap()
    if (!map) return

    if (!navigator.geolocation) {
      setLocationError("unavailable")
      return
    }

    setLocating(true)
    setLocationError(null)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords
        setUserLocation({ lat: latitude, lon: longitude, accuracy })
        setLocating(false)
        map.flyTo({
          center: [longitude, latitude],
          zoom: 13,
          duration: 1200,
        })
      },
      (error) => {
        setLocating(false)
        setLocationError(
          error.code === error.PERMISSION_DENIED ? "denied" : "unavailable"
        )
        if (errorTimer.current) clearTimeout(errorTimer.current)
        errorTimer.current = setTimeout(() => setLocationError(null), 5000)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    )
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
        <Source id="poland-mask" type="geojson" data="/maps/poland-mask.json">
          <Layer
            id="poland-mask-fill"
            type="fill"
            paint={{
              "fill-color": "#f8fafc",
              "fill-opacity": 0.68,
            }}
          />
        </Source>

        <Source id="poland-outline" type="geojson" data="/maps/poland.json">
          <Layer
            id="poland-outline-line"
            type="line"
            paint={{
              "line-color": "#15566a",
              "line-width": 1.5,
              "line-opacity": 0.75,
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
                  "fill-opacity": 0.22,
                }}
              />
              <Layer
                id="selected-waterbody-casing"
                type="line"
                paint={{
                  "line-color": "#ffffff",
                  "line-width": 5,
                  "line-opacity": 0.9,
                }}
              />
              <Layer
                id="selected-waterbody-outline"
                type="line"
                paint={{
                  "line-color": selectedPolygon.color,
                  "line-width": 2.5,
                  "line-opacity": 1,
                }}
              />
            </Source>
          )
        ) : null}

        {userLocation ? (
          <>
            <Source
              id="user-location-accuracy"
              type="geojson"
              data={createAccuracyPolygon(
                userLocation.lon,
                userLocation.lat,
                userLocation.accuracy
              )}
            >
              <Layer
                id="user-location-accuracy-fill"
                type="fill"
                paint={{
                  "fill-color": "#15566a",
                  "fill-opacity": 0.12,
                }}
              />
              <Layer
                id="user-location-accuracy-line"
                type="line"
                paint={{
                  "line-color": "#15566a",
                  "line-width": 1,
                  "line-opacity": 0.45,
                }}
              />
            </Source>
            <Marker
              longitude={userLocation.lon}
              latitude={userLocation.lat}
              anchor="center"
            >
              <span
                role="img"
                aria-label={t("map.yourLocation")}
                title={t("map.yourLocation")}
                className="block size-4 rounded-full border-[3px] border-white bg-primary shadow-md"
              />
            </Marker>
          </>
        ) : null}

        <NavigationControl position="bottom-right" showCompass={false} />
        <AttributionControl compact position="bottom-right" />
      </Map>

      <div className="absolute right-4 bottom-24 z-30 grid justify-items-end gap-2">
        {locationError ? (
          <p
            role="status"
            className="rounded-md border border-border bg-background/95 px-2.5 py-1.5 text-xs shadow-sm"
          >
            {t(
              locationError === "denied"
                ? "map.locationDenied"
                : "map.locationUnavailable"
            )}
          </p>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={handleLocate}
          disabled={locating}
          aria-label={locating ? t("map.locating") : t("map.locate")}
          title={locating ? t("map.locating") : t("map.locate")}
          className="bg-background/95 shadow-md backdrop-blur"
        >
          {locating ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <LocateFixed className="size-4" />
          )}
        </Button>
      </div>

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
