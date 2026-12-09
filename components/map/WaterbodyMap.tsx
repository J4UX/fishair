"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Map, {
  AttributionControl,
  Layer,
  NavigationControl,
  Source,
  type MapLayerMouseEvent,
  type MapRef,
} from "react-map-gl/maplibre"
import type {
  GeoJSONSource,
  Map as MaplibreMap,
  MapGeoJSONFeature,
} from "maplibre-gl"
import type { FeatureCollection, Point } from "geojson"
import "maplibre-gl/dist/maplibre-gl.css"

import type { WaterBody } from "@/lib/map-data"
import { getBiteTier } from "@/lib/map-data"

const MAP_STYLE =
  "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"

const INITIAL_VIEW_STATE = {
  longitude: 19.2,
  latitude: 52.0,
  zoom: 5.9,
}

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
  name: string
  biteChance: number
  x: number
  y: number
}

export function WaterbodyMap({
  waterbodies,
  selectedId,
  focus,
  onSelect,
  onClearSelection,
}: WaterbodyMapProps) {
  const mapRef = useRef<MapRef>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [hovered, setHovered] = useState<HoveredWaterbody | null>(null)

  const geojson = useMemo<FeatureCollection<Point>>(
    () => ({
      type: "FeatureCollection",
      features: waterbodies.map((waterbody) => ({
        type: "Feature",
        properties: {
          id: waterbody.id,
          name: waterbody.name,
          biteChance: waterbody.biteChance,
          tier: getBiteTier(waterbody.biteChance),
        },
        geometry: {
          type: "Point",
          coordinates: [waterbody.lon, waterbody.lat],
        },
      })),
    }),
    [waterbodies]
  )

  const handleLoad = useCallback((event: { target: MaplibreMap }) => {
    const map = event.target

    if (map.getLayer("water")) {
      map.setPaintProperty("water", "fill-color", "#b7dbe5")
      map.setPaintProperty("water", "fill-opacity", 0.9)
    }

    if (map.getLayer("waterway")) {
      map.setPaintProperty("waterway", "line-color", "#4f93a8")
      map.setPaintProperty("waterway", "line-opacity", 0.8)
      map.setPaintProperty("waterway", "line-width", 1.4)
    }

    map.fitBounds(
      [
        [14.12, 49.0],
        [24.15, 54.84],
      ],
      {
        padding: { top: 72, bottom: 56, left: 48, right: 48 },
        duration: 0,
      }
    )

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

  const handleClick = useCallback(
    (event: MapLayerMouseEvent) => {
      const map = mapRef.current?.getMap()
      if (!map) return

      const clusters = map.queryRenderedFeatures(event.point, {
        layers: ["waterbody-clusters"],
      })

      if (clusters.length > 0) {
        const feature = clusters[0] as MapGeoJSONFeature
        const clusterId = feature.properties?.cluster_id
        const source = map.getSource("waterbodies") as
          | GeoJSONSource
          | undefined

        if (source && typeof clusterId === "number") {
          Promise.resolve(source.getClusterExpansionZoom(clusterId))
            .then((zoom) => {
              const geometry = feature.geometry as Point | undefined
              if (!geometry) return
              const [lon, lat] = geometry.coordinates
              map.easeTo({
                center: [lon, lat],
                zoom: zoom ?? 8,
                duration: 500,
              })
            })
            .catch(() => undefined)
        }
        return
      }

      const points = map.queryRenderedFeatures(event.point, {
        layers: ["waterbody-points"],
      })

      if (points.length === 0) {
        onClearSelection()
        return
      }

      const id = points[0].properties?.id as string | undefined
      const waterbody = waterbodies.find((item) => item.id === id)
      if (waterbody) onSelect(waterbody)
    },
    [onClearSelection, onSelect, waterbodies]
  )

  const handleMouseMove = useCallback((event: MapLayerMouseEvent) => {
    const map = mapRef.current?.getMap()
    if (!map) return

    const features = map.queryRenderedFeatures(event.point, {
      layers: ["waterbody-points", "waterbody-clusters"],
    })

    if (features.length === 0) {
      setHovered(null)
      map.getCanvas().style.cursor = ""
      return
    }

    const feature = features[0] as MapGeoJSONFeature
    const isCluster = Boolean(feature.properties?.cluster)

    map.getCanvas().style.cursor = "pointer"

    if (isCluster) {
      setHovered(null)
      return
    }

    setHovered({
      name: String(feature.properties?.name ?? ""),
      biteChance: Number(feature.properties?.biteChance ?? 0),
      x: event.point.x,
      y: event.point.y,
    })
  }, [])

  const handleMouseLeave = useCallback(() => {
    setHovered(null)
    const map = mapRef.current?.getMap()
    if (map) {
      map.getCanvas().style.cursor = ""
    }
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
        interactiveLayerIds={["waterbody-points", "waterbody-clusters"]}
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

        <Source
          id="waterbodies"
          type="geojson"
          data={geojson}
          cluster
          clusterMaxZoom={9}
          clusterRadius={48}
        >
          <Layer
            id="waterbody-clusters"
            type="circle"
            filter={["has", "point_count"]}
            paint={{
              "circle-color": "#15566a",
              "circle-opacity": 0.92,
              "circle-radius": [
                "step",
                ["get", "point_count"],
                14,
                25,
                18,
                100,
                24,
                500,
                30,
              ],
              "circle-stroke-color": "#ffffff",
              "circle-stroke-width": 1.5,
            }}
          />
          <Layer
            id="waterbody-cluster-count"
            type="symbol"
            filter={["has", "point_count"]}
            layout={{
              "text-field": ["get", "point_count_abbreviated"],
              "text-size": 11,
              "text-font": ["Open Sans Bold"],
            }}
            paint={{
              "text-color": "#ffffff",
            }}
          />
          <Layer
            id="waterbody-selected-halo"
            type="circle"
            filter={["==", ["get", "id"], selectedId ?? "__none__"]}
            paint={{
              "circle-radius": 12,
              "circle-color": "#15566a",
              "circle-opacity": 0.22,
            }}
          />
          <Layer
            id="waterbody-points"
            type="circle"
            filter={["!", ["has", "point_count"]]}
            paint={{
              "circle-radius": 5,
              "circle-color": [
                "match",
                ["get", "tier"],
                "excellent",
                "#059669",
                "good",
                "#65a30d",
                "moderate",
                "#d97706",
                "poor",
                "#dc2626",
                "#64748b",
              ],
              "circle-stroke-color": "#ffffff",
              "circle-stroke-width": 1.5,
              "circle-opacity": 0.92,
            }}
          />
        </Source>

        <NavigationControl position="bottom-right" showCompass={false} />
        <AttributionControl compact position="bottom-right" />
      </Map>

      {hovered ? (
        <div
          className="pointer-events-none absolute z-20 grid -translate-x-1/2 -translate-y-[calc(100%+14px)] gap-0.5 rounded-lg border border-border bg-popover px-3 py-2 shadow-lg"
          style={{ left: hovered.x, top: hovered.y }}
        >
          <span className="max-w-56 truncate text-xs font-medium">
            {hovered.name}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {hovered.biteChance}%
          </span>
        </div>
      ) : null}
    </div>
  )
}
