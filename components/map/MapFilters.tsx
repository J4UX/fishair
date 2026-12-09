"use client"

import { useTranslations } from "next-intl"
import { RotateCcw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { FISH_META } from "@/lib/fish-data"
import {
  REGION_KEYS,
  type BiteTier,
  type MapFilterState,
  type WaterType,
} from "@/lib/map-data"

interface MapFiltersProps {
  filters: MapFilterState
  onChange: (patch: Partial<MapFilterState>) => void
  onReset: () => void
}

const WATER_TYPES: Array<"all" | WaterType> = [
  "all",
  "lake",
  "river",
  "reservoir",
]

const CONDITIONS: Array<"all" | BiteTier> = [
  "all",
  "excellent",
  "good",
  "moderate",
  "poor",
]

const selectClassName =
  "h-10 w-full cursor-pointer rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors hover:border-border focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"

export function MapFilters({ filters, onChange, onReset }: MapFiltersProps) {
  const t = useTranslations("mapa")

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {t("filters.waterType")}
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {WATER_TYPES.map((type) => {
            const active = filters.type === type
            return (
              <Button
                key={type}
                type="button"
                size="xs"
                variant={active ? "default" : "outline"}
                aria-pressed={active}
                onClick={() => onChange({ type })}
                className={active ? undefined : "justify-start"}
              >
                {type === "all" ? t("filters.all") : t(`legend.${type}`)}
              </Button>
            )
          })}
        </div>
      </div>

      <div className="grid gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {t("filters.conditions")}
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {CONDITIONS.map((condition) => {
            const active = filters.condition === condition
            return (
              <Button
                key={condition}
                type="button"
                size="xs"
                variant={active ? "default" : "outline"}
                aria-pressed={active}
                onClick={() => onChange({ condition })}
                className={active ? undefined : "justify-start"}
              >
                {condition === "all"
                  ? t("filters.all")
                  : t(`legend.${condition}`)}
              </Button>
            )
          })}
        </div>
      </div>

      <div className="grid gap-2">
        <label
          htmlFor="map-region-filter"
          className="text-xs font-medium text-muted-foreground"
        >
          {t("filters.region")}
        </label>
        <select
          id="map-region-filter"
          value={filters.region}
          onChange={(event) =>
            onChange({ region: event.target.value as MapFilterState["region"] })
          }
          className={selectClassName}
        >
          <option value="all">{t("filters.all")}</option>
          {REGION_KEYS.map((region) => (
            <option key={region} value={region}>
              {t(`regions.${region}`)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-2">
        <label
          htmlFor="map-species-filter"
          className="text-xs font-medium text-muted-foreground"
        >
          {t("filters.fishSpecies")}
        </label>
        <select
          id="map-species-filter"
          value={filters.species}
          onChange={(event) =>
            onChange({
              species: event.target.value as MapFilterState["species"],
            })
          }
          className={selectClassName}
        >
          <option value="all">{t("filters.all")}</option>
          {FISH_META.map((fish) => (
            <option key={fish.key} value={fish.key}>
              {t(`species.${fish.key}`)}
            </option>
          ))}
        </select>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => {
          onReset()
        }}
        className="justify-start gap-2 text-muted-foreground"
      >
        <RotateCcw className="size-3.5" />
        {t("filters.reset")}
      </Button>
    </div>
  )
}
