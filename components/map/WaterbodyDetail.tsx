"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import {
  Cloud,
  Gauge,
  Thermometer,
  Wind,
  X,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import {
  getBiteBadgeVariant,
  getBiteColorHex,
  getBiteTier,
  hashString,
  type WaterBody,
} from "@/lib/map-data"

interface LiveWeather {
  waterTemp: number
  airTemp: number
  pressure: number
  windSpeed: number
  cloudCover: number
}

interface LiveConditions {
  weather: LiveWeather
  speciesChances: Record<string, number>
}

interface WaterbodyDetailProps {
  waterbody: WaterBody
  onClose: () => void
  className?: string
}

function fallbackWeather(waterbody: WaterBody): LiveWeather {
  const hash = hashString(waterbody.name)

  return {
    waterTemp: 13 + (hash % 8),
    airTemp: 17 + (hash % 10),
    pressure: 1006 + (hash % 20),
    windSpeed: 5 + (hash % 18),
    cloudCover: hash % 101,
  }
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Thermometer
  label: string
  value: string
}) {
  return (
    <div className="grid grid-cols-[auto_1fr] items-center gap-2">
      <span className="grid size-7 place-items-center rounded-md bg-secondary text-secondary-foreground">
        <Icon className="size-3.5" />
      </span>
      <div className="grid gap-0.5">
        <dt className="text-[11px] text-muted-foreground">{label}</dt>
        <dd className="text-sm font-medium">{value}</dd>
      </div>
    </div>
  )
}

export function WaterbodyDetail({
  waterbody,
  onClose,
  className,
}: WaterbodyDetailProps) {
  const t = useTranslations("mapa")
  const [live, setLive] = useState<LiveConditions | null>(null)
  const [loading, setLoading] = useState(true)
  const [dragY, setDragY] = useState(0)
  const dragStartRef = useRef<number | null>(null)
  const dragYRef = useRef(0)

  const handleTouchStart = (event: React.TouchEvent) => {
    dragStartRef.current = event.touches[0]?.clientY ?? null
    dragYRef.current = 0
    setDragY(0)
  }

  const handleTouchMove = (event: React.TouchEvent) => {
    if (dragStartRef.current == null) return

    const delta = Math.max(
      0,
      (event.touches[0]?.clientY ?? 0) - dragStartRef.current
    )
    dragYRef.current = delta
    setDragY(delta)
  }

  const handleTouchEnd = () => {
    const shouldClose = dragYRef.current > 72
    dragStartRef.current = null
    dragYRef.current = 0

    if (shouldClose) {
      onClose()
      return
    }

    setDragY(0)
  }

  useEffect(() => {
    let cancelled = false

    const query = waterbody.species.join(",")
    fetch(
      `/api/fishing-conditions?lat=${waterbody.lat}&lng=${waterbody.lon}&species=${query}`
    )
      .then((response) => {
        if (!response.ok) throw new Error("Failed to load conditions")
        return response.json() as Promise<LiveConditions>
      })
      .then((data) => {
        if (!cancelled) {
          setLive(data)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLive(null)
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [waterbody])

  const tier = getBiteTier(waterbody.biteChance)
  const weather = live?.weather ?? fallbackWeather(waterbody)
  const chances = waterbody.species.map((species) => {
    const computed =
      waterbody.biteChance + (hashString(species) % 21) - 10
    return {
      species,
      chance: Math.max(
        15,
        Math.min(95, live?.speciesChances?.[species] ?? computed)
      ),
    }
  })

  return (
    <aside
      className={cn(
        "absolute inset-x-0 bottom-0 z-30 flex max-h-[58dvh] flex-col rounded-t-2xl border-t border-border bg-background shadow-xl lg:inset-x-auto lg:top-4 lg:right-4 lg:bottom-auto lg:max-h-[calc(100%-2rem)] lg:w-[360px] lg:rounded-xl lg:border",
        dragY > 0
          ? "transition-none"
          : "transition-transform duration-200 ease-out",
        className
      )}
      style={
        dragY > 0
          ? { transform: `translateY(${dragY}px)` }
          : undefined
      }
      aria-label={waterbody.name}
    >
      <div
        className="shrink-0 touch-none select-none"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="flex justify-center pt-2 pb-1 lg:hidden">
          <span
            aria-hidden="true"
            className="h-1.5 w-12 rounded-full bg-muted-foreground/30"
          />
        </div>

        <div className="flex items-start justify-between gap-3 border-b border-border p-4">
          <div className="grid min-w-0 gap-1.5">
            <h2 className="truncate text-lg font-semibold tracking-tight">
              {waterbody.name}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="secondary">
                {t(`legend.${waterbody.type}`)}
              </Badge>
              <Badge variant="outline">
                {t(`regions.${waterbody.region}`)}
              </Badge>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label={t("map.closePanel")}
            className="shrink-0"
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-5 overflow-y-auto p-4">
        <div className="grid gap-2">
          <div className="flex items-end justify-between gap-3">
            <div className="grid gap-0.5">
              <span className="text-xs text-muted-foreground">
                {t("detail.biteChance")}
              </span>
              <span className="text-3xl font-semibold tracking-tight">
                {waterbody.biteChance}%
              </span>
            </div>
            <Badge variant={getBiteBadgeVariant(tier)}>
              {t(`legend.${tier}`)}
            </Badge>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${waterbody.biteChance}%` }}
            />
          </div>
        </div>

        <div className="grid gap-2.5">
          <h3 className="text-xs font-medium text-muted-foreground">
            {t("detail.conditions")}
          </h3>
          {loading ? (
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-11 rounded-md" />
              ))}
            </div>
          ) : (
            <dl className="grid grid-cols-2 gap-3">
              <Metric
                icon={Thermometer}
                label={t("detail.waterTemp")}
                value={`${Math.round(weather.waterTemp)}°C`}
              />
              <Metric
                icon={Thermometer}
                label={t("detail.airTemp")}
                value={`${Math.round(weather.airTemp)}°C`}
              />
              <Metric
                icon={Gauge}
                label={t("detail.pressure")}
                value={`${Math.round(weather.pressure)} hPa`}
              />
              <Metric
                icon={Wind}
                label={t("detail.wind")}
                value={`${Math.round(weather.windSpeed)} km/h`}
              />
              <Metric
                icon={Cloud}
                label={t("detail.cloudCover")}
                value={`${Math.round(weather.cloudCover)}%`}
              />
            </dl>
          )}
        </div>

        <div className="grid gap-2.5">
          <h3 className="text-xs font-medium text-muted-foreground">
            {t("detail.realtimeBiteChance")}
          </h3>
          <div className="grid gap-2.5">
            {chances.map(({ species, chance }) => {
              const speciesTier = getBiteTier(chance)
              return (
                <div key={species} className="grid gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">
                      {t(`species.${species}`)}
                    </span>
                    <span className="text-muted-foreground">
                      {Math.round(chance)}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${chance}%`,
                        backgroundColor: getBiteColorHex(speciesTier),
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <p className="border-t border-border pt-3 text-[11px] leading-relaxed text-muted-foreground">
          {t("map.demoNotice")}
        </p>
      </div>
    </aside>
  )
}
