"use client"

import dynamic from "next/dynamic"
import {
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react"
import { useLocale, useTranslations } from "next-intl"
import { List, Loader2, MapPin, SlidersHorizontal } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/EmptyState"
import { PageBreadcrumbs } from "@/components/layout/PageBreadcrumbs"
import { MapFilters } from "@/components/map/MapFilters"
import { WaterbodyDetail } from "@/components/map/WaterbodyDetail"
import { WaterbodySearch } from "@/components/map/WaterbodySearch"
import type { MapFocus } from "@/components/map/WaterbodyMap"
import { cn } from "@/lib/utils"
import {
  DEFAULT_MAP_FILTERS,
  REGION_CENTERS,
  enrichWaterBody,
  getBiteBadgeVariant,
  getBiteTier,
  type MapFilterState,
  type RawWaterBody,
  type WaterBody,
} from "@/lib/map-data"

const WaterbodyMap = dynamic(
  () =>
    import("@/components/map/WaterbodyMap").then(
      (module) => module.WaterbodyMap
    ),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full w-full place-items-center bg-secondary/40">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    ),
  }
)

function WaterbodyRow({
  waterbody,
  selected,
  onSelect,
}: {
  waterbody: WaterBody
  selected: boolean
  onSelect: (waterbody: WaterBody) => void
}) {
  const t = useTranslations("mapa")
  const tier = getBiteTier(waterbody.biteChance)

  return (
    <button
      type="button"
      onClick={() => onSelect(waterbody)}
      aria-pressed={selected}
      className={cn(
        "grid w-full min-w-0 cursor-pointer gap-1.5 rounded-lg border p-3 text-left transition-colors select-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none",
        selected
          ? "border-primary/25 bg-secondary"
          : "border-transparent hover:bg-secondary/60"
      )}
    >
      <span className="flex min-w-0 items-start justify-between gap-2">
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {waterbody.name}
        </span>
        <Badge variant={getBiteBadgeVariant(tier)} className="shrink-0">
          {waterbody.biteChance}%
        </Badge>
      </span>
      <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
        <span>{t(`legend.${waterbody.type}`)}</span>
        <span aria-hidden="true">·</span>
        <span className="truncate">
          {t(`regions.${waterbody.region}`)}
        </span>
      </span>
    </button>
  )
}

function ListSkeleton() {
  return (
    <div className="grid gap-1 p-2">
      {Array.from({ length: 8 }).map((_, index) => (
        <div key={index} className="grid gap-2 rounded-lg p-3">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-5 w-12" />
          </div>
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
}

export function MapaPage() {
  const t = useTranslations("mapa")
  const tCommon = useTranslations("common")
  const locale = useLocale()
  const numberFormatter = useMemo(
    () => new Intl.NumberFormat(locale),
    [locale]
  )

  const [waterbodies, setWaterbodies] = useState<WaterBody[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [filters, setFilters] = useState<MapFilterState>(DEFAULT_MAP_FILTERS)
  const [query, setQuery] = useState("")
  const deferredQuery = useDeferredValue(query)
  const [selected, setSelected] = useState<WaterBody | null>(null)
  const [focus, setFocus] = useState<MapFocus | null>(null)
  const [listOpen, setListOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [desktopPanel, setDesktopPanel] = useState<"filters" | "list">("list")
  const isSearching = query.trim().length > 0
  const activeFilterCount =
    (filters.type !== "all" ? 1 : 0) +
    (filters.region !== "all" ? 1 : 0) +
    (filters.species !== "all" ? 1 : 0) +
    (filters.condition !== "all" ? 1 : 0)

  useEffect(() => {
    let cancelled = false

    fetch("/data/waterbodies.json")
      .then((response) => {
        if (!response.ok) throw new Error("Failed to load waterbodies")
        return response.json() as Promise<RawWaterBody[]>
      })
      .then((rows) => {
        if (cancelled) return
        startTransition(() => {
          setWaterbodies(rows.map((row, index) => enrichWaterBody(row, index)))
        })
        setLoadError(false)
        setLoading(false)
      })
      .catch(() => {
        if (cancelled) return
        setLoadError(true)
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const retryLoad = useCallback(() => {
    setLoading(true)
    setLoadError(false)
    setReloadKey((key) => key + 1)
  }, [])

  const filtered = useMemo(() => {
    const normalizedQuery = deferredQuery.trim().toLowerCase()

    return waterbodies.filter((waterbody) => {
      if (filters.type !== "all" && waterbody.type !== filters.type) {
        return false
      }
      if (filters.region !== "all" && waterbody.region !== filters.region) {
        return false
      }
      if (
        filters.species !== "all" &&
        !waterbody.species.includes(filters.species)
      ) {
        return false
      }
      if (
        filters.condition !== "all" &&
        getBiteTier(waterbody.biteChance) !== filters.condition
      ) {
        return false
      }
      if (
        normalizedQuery.length > 0 &&
        !waterbody.name.toLowerCase().includes(normalizedQuery)
      ) {
        return false
      }
      return true
    })
  }, [deferredQuery, filters, waterbodies])

  const uniqueCount = useMemo(() => {
    const names = new Set<string>()
    for (const waterbody of filtered) names.add(waterbody.name)
    return names.size
  }, [filtered])

  const listItems = useMemo(() => {
    const seen = new Set<string>()
    const items: WaterBody[] = []
    const sorted = [...filtered].sort(
      (first, second) =>
        second.biteChance - first.biteChance ||
        first.name.localeCompare(second.name, "pl")
    )

    for (const waterbody of sorted) {
      if (seen.has(waterbody.name)) continue
      seen.add(waterbody.name)
      items.push(waterbody)
      if (items.length >= 250) break
    }

    return items
  }, [filtered])

  const searchResults = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (normalizedQuery.length < 2) return []

    const seen = new Set<string>()
    const results: WaterBody[] = []

    for (const waterbody of waterbodies) {
      if (!waterbody.name.toLowerCase().includes(normalizedQuery)) continue
      if (seen.has(waterbody.name)) continue
      seen.add(waterbody.name)
      results.push(waterbody)
      if (results.length >= 8) break
    }

    return results
  }, [query, waterbodies])

  const handleFilterChange = useCallback(
    (patch: Partial<MapFilterState>) => {
      setFilters((current) => ({ ...current, ...patch }))

      if (patch.region === undefined) return

      setSelected(null)

      if (patch.region === "all") {
        setFocus({
          lat: 51.9194,
          lon: 19.1451,
          zoom: 6,
          nonce: Date.now(),
        })
        return
      }

      const center = REGION_CENTERS.find(
        (region) => region.key === patch.region
      )

      if (center) {
        setFocus({
          lat: center.lat,
          lon: center.lon,
          zoom: 7.5,
          nonce: Date.now(),
        })
      }
    },
    []
  )

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_MAP_FILTERS)
    setSelected(null)
    setFocus({
      lat: 51.9194,
      lon: 19.1451,
      zoom: 6,
      nonce: Date.now(),
    })
  }, [])

  const focusOnWaterbody = useCallback((waterbody: WaterBody) => {
    setFocus({
      lat: waterbody.lat,
      lon: waterbody.lon,
      zoom: waterbody.type === "river" ? 12 : 10.8,
      nonce: Date.now(),
    })
  }, [])

  const handleListSelect = useCallback(
    (waterbody: WaterBody) => {
      setSelected(waterbody)
      focusOnWaterbody(waterbody)
      setListOpen(false)
    },
    [focusOnWaterbody]
  )

  const handleSearchSelect = useCallback(
    (waterbody: WaterBody) => {
      setSelected(waterbody)
      focusOnWaterbody(waterbody)
      setQuery("")
    },
    [focusOnWaterbody]
  )

  const emptyList = (
    <EmptyState
      icon={MapPin}
      title={t("map.noSpotsFound")}
      description={t("map.demoNotice")}
      className="py-10"
      action={
        <Button variant="outline" size="sm" onClick={resetFilters}>
          {t("filters.reset")}
        </Button>
      }
    />
  )

  const listContent = loading ? (
    <ListSkeleton />
  ) : loadError ? (
    <EmptyState
      icon={MapPin}
      title={t("map.loadError")}
      className="py-10"
      action={
        <Button variant="outline" size="sm" onClick={retryLoad}>
          {t("map.retry")}
        </Button>
      }
    />
  ) : listItems.length === 0 ? (
    emptyList
  ) : (
    <div className="grid min-w-0 gap-1 p-2">
      {listItems.map((waterbody) => (
        <WaterbodyRow
          key={waterbody.id}
          waterbody={waterbody}
          selected={selected?.id === waterbody.id}
          onSelect={handleListSelect}
        />
      ))}
      {uniqueCount > listItems.length ? (
        <p className="px-3 py-2 text-xs text-muted-foreground">
          {t("map.showing", {
            shown: numberFormatter.format(listItems.length),
            total: numberFormatter.format(uniqueCount),
          })}
        </p>
      ) : null}
    </div>
  )

  return (
    <div className="fixed inset-x-0 top-[calc(4rem+1px)] bottom-0 z-40 overflow-hidden">
      <h1 className="sr-only">{t("title")}</h1>

      <div className="absolute inset-0">
        <WaterbodyMap
          waterbodies={waterbodies}
          selectedId={selected?.id ?? null}
          focus={focus}
          onSelect={(waterbody) => setSelected(waterbody)}
          onClearSelection={() => setSelected(null)}
        />
      </div>

      <div className="pointer-events-none absolute inset-0 z-30 hidden lg:block">
        <div className="pointer-events-auto absolute top-4 bottom-4 left-4 flex w-[350px] flex-col gap-2">
          <div className="relative z-20 grid gap-2 rounded-xl border border-border bg-background/95 p-3 shadow-lg backdrop-blur-md">
            <PageBreadcrumbs items={[{ label: t("title") }]} />
            <WaterbodySearch
              value={query}
              results={searchResults}
              onChange={setQuery}
              onSelect={handleSearchSelect}
            />
          </div>

          {!isSearching ? (
            <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-background/95 shadow-lg backdrop-blur-md">
              <div className="grid shrink-0 grid-cols-2 gap-1 border-b border-border p-2">
                <Button
                  type="button"
                  size="sm"
                  variant={desktopPanel === "filters" ? "default" : "ghost"}
                  onClick={() => setDesktopPanel("filters")}
                  className="justify-center gap-1.5"
                >
                  <SlidersHorizontal className="size-3.5" />
                  {t("filters.title")}
                  {activeFilterCount > 0 ? (
                    <span className="text-xs opacity-80">
                      ({activeFilterCount})
                    </span>
                  ) : null}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={desktopPanel === "list" ? "default" : "ghost"}
                  onClick={() => setDesktopPanel("list")}
                  className="min-w-0 justify-center gap-1 px-2"
                >
                  <List className="size-3.5 shrink-0" />
                  <span className="min-w-0 truncate">{t("map.listTitle")}</span>
                  <span className="shrink-0 text-[11px] tabular-nums opacity-70">
                    ({numberFormatter.format(uniqueCount)})
                  </span>
                </Button>
              </div>

              {desktopPanel === "filters" ? (
                <>
                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
                    <MapFilters
                      filters={filters}
                      onChange={handleFilterChange}
                      onReset={resetFilters}
                    />
                  </div>
                  <div className="shrink-0 border-t border-border p-3">
                    <Button
                      type="button"
                      className="w-full"
                      onClick={() => setDesktopPanel("list")}
                    >
                      {t("map.showResults", { count: uniqueCount })}
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-3">
                    <h2 className="text-sm font-semibold">
                      {t("map.listTitle")}
                    </h2>
                    <span className="text-xs text-muted-foreground">
                      {t("map.results", { count: uniqueCount })}
                    </span>
                  </div>
                  <ScrollArea className="min-h-0 min-w-0 flex-1">
                    {listContent}
                  </ScrollArea>
                </>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <div className="absolute inset-x-3 top-3 z-30 grid gap-2 lg:hidden">
        <div className="grid gap-2 rounded-xl border border-border bg-background/95 p-3 shadow-lg backdrop-blur-md">
          <PageBreadcrumbs items={[{ label: t("title") }]} />
          <WaterbodySearch
            value={query}
            results={searchResults}
            onChange={setQuery}
            onSelect={handleSearchSelect}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full bg-background/95 backdrop-blur"
            onClick={() => setListOpen(true)}
          >
            <List data-icon="inline-start" />
            <span className="truncate">{t("map.listTitle")}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full bg-background/95 backdrop-blur"
            onClick={() => setFiltersOpen(true)}
          >
            <SlidersHorizontal data-icon="inline-start" />
            <span className="truncate">{t("filters.title")}</span>
          </Button>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-4 left-4 z-20 hidden rounded-lg border border-border bg-background/95 p-3 shadow-sm backdrop-blur sm:block lg:left-[382px]">
        <p className="text-xs font-semibold">{t("legend.title")}</p>
        <div className="grid gap-1.5 pt-2">
          <div className="flex items-center gap-2">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: "#0b6fa4" }}
            />
            <span className="text-xs text-muted-foreground">
              {t("legend.water")}
            </span>
          </div>
          <p className="pt-1 text-[10px] font-medium text-muted-foreground/80">
            {t("legend.selectedConditions")}
          </p>
          {(
            [
              ["excellent", "#059669"],
              ["good", "#65a30d"],
              ["moderate", "#d97706"],
              ["poor", "#dc2626"],
            ] as const
          ).map(([tier, color]) => (
            <div key={tier} className="flex items-center gap-2">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: color }}
              />
              <span className="text-xs text-muted-foreground">
                {t(`legend.${tier}`)}
              </span>
            </div>
          ))}
        </div>
      </div>

          {loading ? (
            <div className="absolute inset-0 z-20 grid place-items-center bg-background/40 backdrop-blur-[2px]">
              <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-sm">
                <Loader2 className="size-4 animate-spin text-muted-foreground" />
                {t("map.loadingSpots")}
              </div>
            </div>
          ) : null}

          {loadError ? (
            <div className="absolute inset-x-4 top-24 z-30 mx-auto grid max-w-md gap-3 rounded-lg border border-destructive/20 bg-background p-4 shadow-sm">
              <p className="text-sm">{t("map.loadError")}</p>
              <Button
                variant="outline"
                size="sm"
                className="justify-self-start"
                onClick={retryLoad}
              >
                {t("map.retry")}
              </Button>
            </div>
          ) : null}

      {selected ? (
        <WaterbodyDetail
          key={selected.id}
          waterbody={selected}
          onClose={() => setSelected(null)}
        />
      ) : null}

      <Sheet open={listOpen} onOpenChange={setListOpen}>
        <SheetContent
          side="bottom"
          closeLabel={tCommon("close")}
          className="flex flex-col gap-0 overflow-hidden p-0"
          style={{ height: "82dvh" }}
        >
          <SheetHeader className="shrink-0 border-b border-border px-4 py-3 pr-12">
            <SheetTitle>{t("map.listTitle")}</SheetTitle>
            <SheetDescription>
              {t("map.results", { count: uniqueCount })}
            </SheetDescription>
          </SheetHeader>
          <ScrollArea className="min-h-0 flex-1 overflow-hidden overscroll-contain">
            {listContent}
          </ScrollArea>
          <div
            className="shrink-0 border-t border-border p-4"
            style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
          >
            <Button
              type="button"
              className="w-full"
              onClick={() => setListOpen(false)}
            >
              {tCommon("close")}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent
          side="bottom"
          closeLabel={tCommon("close")}
          className="flex flex-col gap-0 overflow-hidden p-0"
          style={{ maxHeight: "88dvh" }}
        >
          <SheetHeader className="shrink-0 border-b border-border px-4 py-3 pr-12">
            <SheetTitle>{t("filters.title")}</SheetTitle>
            <SheetDescription>
              {t("map.results", { count: uniqueCount })}
            </SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
            <MapFilters
              filters={filters}
              onChange={handleFilterChange}
              onReset={resetFilters}
            />
          </div>
          <div
            className="shrink-0 border-t border-border p-4"
            style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
          >
            <Button
              type="button"
              className="w-full"
              onClick={() => setFiltersOpen(false)}
            >
              {tCommon("close")}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
