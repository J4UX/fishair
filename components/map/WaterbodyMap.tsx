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
  FilterSpecification,
  Map as MaplibreMap,
  MapGeoJSONFeature,
  Point as MaplibrePoint,
} from "maplibre-gl"
import type { Feature, Polygon, Position } from "geojson"
import { useTranslations } from "next-intl"
import { LocateFixed, Loader2 } from "lucide-react"
import "maplibre-gl/dist/maplibre-gl.css"

import { Button } from "@/components/ui/button"
import type { WaterBody } from "@/lib/map-data"
import { getBiteColorHex, getBiteTier, getWaterbodyFocusZoom } from "@/lib/map-data"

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
const NO_MATCH_FILTER: FilterSpecification = [
  "==",
  ["get", "name"],
  "__none__",
]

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

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/^jezioro\s+/, "")
    .replace(/\s+/g, " ")
    .trim()
}

function buildNameFilter(waterbody: WaterBody): FilterSpecification {
  const stripped = waterbody.name.replace(/^jezioro\s+/i, "").trim()
  const variants = Array.from(
    new Set([waterbody.name, stripped, `Jezioro ${stripped}`])
  ).map((value) => value.toLowerCase())

  return [
    "in",
    ["downcase", ["get", "name"]],
    ["literal", variants],
  ]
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

    if (styleWater?.source && styleWater["source-layer"]) {
      const firstSymbol = map
        .getStyle()
        .layers?.find((layer) => layer.type === "symbol")?.id

      if (!map.getLayer("water-outline")) {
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

      if (!map.getLayer("selected-water-fill")) {
        map.addLayer(
          {
            id: "selected-water-fill",
            type: "fill",
            source: styleWater.source,
            "source-layer": styleWater["source-layer"],
            filter: NO_MATCH_FILTER,
            paint: {
              "fill-color": WATER_OUTLINE,
              "fill-opacity": 0.18,
            },
          },
          firstSymbol
        )
      }

      if (!map.getLayer("selected-water-outline")) {
        map.addLayer(
          {
            id: "selected-water-outline",
            type: "line",
            source: styleWater.source,
            "source-layer": styleWater["source-layer"],
            filter: NO_MATCH_FILTER,
            paint: {
              "line-color": WATER_OUTLINE,
              "line-width": 3,
              "line-opacity": 1,
            },
          },
          firstSymbol
        )
      }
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
    if (!mapLoaded) return

    const map = mapRef.current?.getMap()
    if (!map) return

    const hideSelectedLayers = () => {
      if (map.getLayer("selected-water-fill")) {
        map.setLayoutProperty("selected-water-fill", "visibility", "none")
      }
      if (map.getLayer("selected-water-outline")) {
        map.setLayoutProperty("selected-water-outline", "visibility", "none")
      }
    }

    const selected = waterbodies.find((item) => item.id === selectedId)

    // Rivers use the waterway line layer in CARTO. Applying the lake fill
    // filter to them paints an oversized corridor, so only lakes and
    // reservoirs get the polygon highlight.
    if (!selected || selected.type === "river") {
      hideSelectedLayers()
      return
    }

    const filter = buildNameFilter(selected)
    const color = getBiteColorHex(getBiteTier(selected.biteChance))

    if (map.getLayer("selected-water-fill")) {
      map.setLayoutProperty("selected-water-fill", "visibility", "visible")
      map.setFilter("selected-water-fill", filter)
      map.setPaintProperty("selected-water-fill", "fill-color", color)
    }

    if (map.getLayer("selected-water-outline")) {
      map.setLayoutProperty("selected-water-outline", "visibility", "visible")
      map.setFilter("selected-water-outline", filter)
      map.setPaintProperty("selected-water-outline", "line-color", color)
    }
  }, [selectedId, waterbodies, mapLoaded])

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
                : 0.02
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

      const hit = resolveWaterbody(map, event.point, "click")

      if (!hit) {
        setHovered(null)
        onClearSelection()
        return
      }

      setHovered(null)
      onSelect(hit)

      if (map.getZoom() < 13) {
        map.flyTo({
          center: [hit.lon, hit.lat],
          zoom: getWaterbodyFocusZoom(hit),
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

      const hit = resolveWaterbody(map, event.point, "hover")

      if (hit) {
        setHovered({
          waterbody: hit,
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
