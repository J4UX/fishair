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
import {
  getBiteColorHex,
  getBiteTier,
  getWaterbodyFocusZoom,
} from "@/lib/map-data"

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

interface HoveredWaterbody {
  waterbody: WaterBody
  x: number
  y: number
}

interface UserLocation {
  lat: number
  lon: number
  accuracy: number
}

interface SelectedShape {
  id: string
  color: string
  waterbodyType: WaterBody["type"]
  kind: "line" | "polygon"
  data: FeatureCollection<LineString | MultiLineString | Polygon | MultiPolygon>
}

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/^(jezioro|jez\.?|lake)\s+/, "")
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

function isPolygonFeature(
  feature: Feature
): feature is Feature<Polygon | MultiPolygon> {
  return (
    feature.geometry?.type === "Polygon" ||
    feature.geometry?.type === "MultiPolygon"
  )
}

function isLineFeature(
  feature: Feature
): feature is Feature<LineString | MultiLineString> {
  return (
    feature.geometry?.type === "LineString" ||
    feature.geometry?.type === "MultiLineString"
  )
}

function ringArea(ring: Position[]): number {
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

function largestPolygon(
  features: Feature<Polygon | MultiPolygon>[]
): Feature<Polygon | MultiPolygon> | null {
  let best: Feature<Polygon | MultiPolygon> | null = null
  let bestArea = 0

  for (const feature of features) {
    const area = geometryArea(feature.geometry)
    if (area > bestArea) {
      best = feature
      bestArea = area
    }
  }

  return best
}

function keepOnlyWaterPolygons(
  features: Feature<Polygon | MultiPolygon>[]
): Feature<Polygon | MultiPolygon>[] {
  const water = features.filter((feature) => {
    const properties = feature.properties ?? {}
    return properties.natural === "water" || Boolean(properties.water)
  })

  if (water.length > 0) return water

  const notIsland = features.filter((feature) => {
    const properties = feature.properties ?? {}
    return properties.place !== "islet" && properties.place !== "island"
  })

  const largest = largestPolygon(notIsland)
  return largest ? [largest] : []
}

function selectShape(
  collection: FeatureCollection,
  waterbodyType: WaterBody["type"]
): Pick<SelectedShape, "kind" | "data"> | null {
  const features = collection.features.filter(
    (feature): feature is Feature => Boolean(feature?.geometry)
  )
  const polygons = features.filter(isPolygonFeature)
  const lines = features.filter(isLineFeature)

  if (waterbodyType === "river") {
    // Rivers must never be painted with their broad water polygon. The OSM
    // waterway line is the correct, narrow geometry.
    if (lines.length > 0) {
      return {
        kind: "line",
        data: { type: "FeatureCollection", features: lines },
      }
    }

    const waterPolygons = keepOnlyWaterPolygons(polygons)
    if (waterPolygons.length === 0) return null

    return {
      kind: "polygon",
      data: { type: "FeatureCollection", features: waterPolygons },
    }
  }

  const waterPolygons = keepOnlyWaterPolygons(polygons)
  if (waterPolygons.length === 0) return null

  return {
    kind: "polygon",
    data: { type: "FeatureCollection", features: waterPolygons },
  }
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
    let bounds: [[number, number], [number, number]] | null = null

    for (const child of geometry.geometries) {
      const childBounds = geometryBounds(child)
      if (!childBounds) continue

      bounds = bounds
        ? [
            [
              Math.min(bounds[0][0], childBounds[0][0]),
              Math.min(bounds[0][1], childBounds[0][1]),
            ],
            [
              Math.max(bounds[1][0], childBounds[1][0]),
              Math.max(bounds[1][1], childBounds[1][1]),
            ],
          ]
        : childBounds
    }

    return bounds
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
    !Number.isFinite(maxLat) ||
    minLon >= maxLon ||
    minLat >= maxLat
  ) {
    return null
  }

  return [
    [minLon, minLat],
    [maxLon, maxLat],
  ]
}

function fitShapeToMap(map: MaplibreMap, data: FeatureCollection) {
  let bounds: [[number, number], [number, number]] | null = null

  for (const feature of data.features) {
    if (!feature.geometry) continue
    const next = geometryBounds(feature.geometry)
    if (!next) continue

    bounds = bounds
      ? [
          [
            Math.min(bounds[0][0], next[0][0]),
            Math.min(bounds[0][1], next[0][1]),
          ],
          [
            Math.max(bounds[1][0], next[1][0]),
            Math.max(bounds[1][1], next[1][1]),
          ],
        ]
      : next
  }

  if (!bounds) return

  const width = window.innerWidth
  const height = window.innerHeight
  const isDesktop = width >= 1024

  const padding = isDesktop
    ? { top: 80, bottom: 80, left: 390, right: 400 }
    : {
        top: 130,
        bottom: Math.round(height * 0.58) + 24,
        left: 24,
        right: 24,
      }

  const canvas = map.getCanvas()
  if (
    canvas.clientWidth <= 0 ||
    canvas.clientHeight <= 0 ||
    padding.left + padding.right >= canvas.clientWidth ||
    padding.top + padding.bottom >= canvas.clientHeight
  ) {
    return
  }

  try {
    map.fitBounds(bounds, {
      padding,
      maxZoom: 14.5,
      duration: 800,
    })
  } catch {
    // Ignore invalid bounds; the highlight is still useful.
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
  const [mapLoaded, setMapLoaded] = useState(false)
  const [hovered, setHovered] = useState<HoveredWaterbody | null>(null)
  const [selectedShape, setSelectedShape] = useState<SelectedShape | null>(
    null
  )
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState<
    "denied" | "unavailable" | null
  >(null)
  const errorTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const selectionRequest = useRef(0)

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

    map.setPaintProperty("water", "fill-color", WATER_FILL)
    map.setPaintProperty("water", "fill-opacity", 0.62)

    if (map.getLayer("water_shadow")) {
      map.setLayoutProperty("water_shadow", "visibility", "none")
    }

    map.setPaintProperty("waterway", "line-color", WATER_OUTLINE)
    map.setPaintProperty("waterway", "line-opacity", 0.9)
    map.setPaintProperty("waterway", "line-width", 1.4)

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
      duration: 900,
    })
  }, [focus, mapLoaded])

  useEffect(() => {
    if (!selectedId) return

    const waterbody = waterbodies.find((item) => item.id === selectedId)
    if (!waterbody?.osmId) return

    const color = getBiteColorHex(getBiteTier(waterbody.biteChance))
    const requestId = ++selectionRequest.current
    let cancelled = false

    fetch(`/api/osm-geometry?osmId=${encodeURIComponent(waterbody.osmId)}`)
      .then((response) => {
        if (!response.ok) throw new Error("Could not load waterbody geometry")
        return response.json() as Promise<FeatureCollection>
      })
      .then((collection) => {
        if (cancelled || selectionRequest.current !== requestId) return

        const shape = selectShape(collection, waterbody.type)
        if (!shape) return

        setSelectedShape({
          id: selectedId,
          color,
          waterbodyType: waterbody.type,
          ...shape,
        })

        const map = mapRef.current?.getMap()
        if (map) fitShapeToMap(map, shape.data)
      })
      .catch(() => {
        // Keep the panel usable even if the highlight geometry is unavailable.
      })

    return () => {
      cancelled = true
    }
  }, [selectedId, waterbodies])

  const resolveWaterbody = useCallback(
    (
      map: MaplibreMap,
      point: MaplibrePoint,
      mode: "hover" | "click" = "click"
    ): WaterBody | null => {
      if (!map.getLayer("water")) return null

      const features = map.queryRenderedFeatures(point, {
        layers: ["water", "waterway"],
      })
      const cursor = map.unproject(point)
      let best: { waterbody: WaterBody; score: number } | null = null

      for (const feature of features as MapGeoJSONFeature[]) {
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
            const score = dx * dx + dy * dy

            if (!best || score < best.score) {
              best = { waterbody, score }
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
          const zoom = map.getZoom()
          const hasWater = features.length > 0
          const radius = hasWater
            ? zoom < 8
              ? 1.2
              : zoom < 11
                ? 0.25
                : 0.08
            : zoom < 8
              ? 0.1
              : zoom < 11
                ? 0.04
                : 0.012
          const candidates = getNearbyWaterbodies(
            cursor.lat,
            cursor.lng,
            radius
          )
          const maxDistance = radius * radius

          for (const waterbody of candidates) {
            const dx =
              (waterbody.lon - cursor.lng) *
              Math.cos((cursor.lat * Math.PI) / 180)
            const dy = waterbody.lat - cursor.lat
            const distance = dx * dx + dy * dy

            if (distance > maxDistance) continue
            if (!best || distance < best.score) {
              best = { waterbody, score: distance }
            }
          }
        }
      }

      return best?.waterbody ?? null
    },
    [getNearbyWaterbodies, nameLookup]
  )

  const handleClick = useCallback(
    (event: MapLayerMouseEvent) => {
      const map = mapRef.current?.getMap()
      if (!map) return

      const waterbody = resolveWaterbody(map, event.point, "click")

      if (!waterbody) {
        setHovered(null)
        onClearSelection()
        return
      }

      setHovered(null)
      onSelect(waterbody)

      if (map.getZoom() < 13) {
        map.flyTo({
          center: [waterbody.lon, waterbody.lat],
          zoom: getWaterbodyFocusZoom(waterbody),
          duration: 900,
        })
      }
    },
    [onClearSelection, onSelect, resolveWaterbody]
  )

  const handleMouseMove = useCallback(
    (event: MapLayerMouseEvent) => {
      const map = mapRef.current?.getMap()
      if (!map) return

      const waterbody = resolveWaterbody(map, event.point, "hover")

      if (waterbody) {
        setHovered({
          waterbody,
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

  const activeShape =
    selectedShape && selectedShape.id === selectedId ? selectedShape : null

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

        {activeShape?.kind === "line" ? (
          <Source
            id="selected-waterbody"
            type="geojson"
            data={activeShape.data}
          >
            <Layer
              id="selected-waterbody-casing"
              source="selected-waterbody"
              type="line"
              paint={{
                "line-color": "#ffffff",
                "line-width": 7,
                "line-opacity": 0.9,
              }}
            />
            <Layer
              id="selected-waterbody-line"
              source="selected-waterbody"
              type="line"
              paint={{
                "line-color": activeShape.color,
                "line-width": 4,
                "line-opacity": 0.95,
              }}
            />
          </Source>
        ) : activeShape ? (
          <Source
            id="selected-waterbody"
            type="geojson"
            data={activeShape.data}
          >
            {activeShape.waterbodyType !== "river" ? (
              <Layer
                id="selected-waterbody-fill"
                source="selected-waterbody"
                type="fill"
                paint={{
                  "fill-color": activeShape.color,
                  "fill-opacity": 0.38,
                }}
              />
            ) : null}
            <Layer
              id="selected-waterbody-casing"
              source="selected-waterbody"
              type="line"
              paint={{
                "line-color": "#ffffff",
                "line-width": 5,
                "line-opacity": 0.9,
              }}
            />
            <Layer
              id="selected-waterbody-outline"
              source="selected-waterbody"
              type="line"
              paint={{
                "line-color": activeShape.color,
                "line-width": 2.5,
                "line-opacity": 1,
              }}
            />
          </Source>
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
