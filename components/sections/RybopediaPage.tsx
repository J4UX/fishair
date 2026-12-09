"use client"

import { useMemo, useState } from "react"
import { useTranslations } from "next-intl"
import { ArrowRight, Fish, Search } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Container } from "@/components/layout/Container"
import { PageHeader } from "@/components/layout/PageHeader"
import { EmptyState } from "@/components/shared/EmptyState"
import {
  FISH_CATEGORIES,
  FISH_META,
  type FishCategory,
  type FishContent,
} from "@/lib/fish-data"
import { Link } from "@/src/i18n/navigation"
import { cn } from "@/lib/utils"

type CategoryFilter = "all" | FishCategory

export function RybopediaPage() {
  const t = useTranslations("rybopedia")
  const tCommon = useTranslations("common")
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState<CategoryFilter>("all")

  const fishData = useMemo(
    () =>
      FISH_META.map((meta) => ({
        ...meta,
        ...(t.raw(`fish.${meta.key}`) as FishContent),
      })),
    [t]
  )

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return fishData.filter((fish) => {
      const matchesSearch =
        query.length === 0 ||
        fish.name.toLowerCase().includes(query) ||
        fish.latinName.toLowerCase().includes(query)
      const matchesCategory =
        category === "all" || fish.category === category
      return matchesSearch && matchesCategory
    })
  }, [fishData, search, category])

  return (
    <Container className="grid gap-8 py-10 sm:py-12">
      <PageHeader
        title={t("title")}
        description={t("description")}
        breadcrumbs={[{ label: t("title") }]}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("search")}
            className="pl-9"
            aria-label={t("search")}
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label={t("categories.all")}>
          {(["all", ...FISH_CATEGORIES] as const).map((key) => {
            const active = category === key
            return (
              <Button
                key={key}
                type="button"
                size="sm"
                variant={active ? "default" : "outline"}
                aria-pressed={active}
                onClick={() => setCategory(key)}
                className={cn(!active && "text-muted-foreground")}
              >
                {t(`categories.${key}`)}
              </Button>
            )
          })}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((fish) => (
            <Link
              key={fish.slug}
              href={`/rybopedia/${fish.slug}`}
              className="group block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <Card className="h-full shadow-none transition-colors group-hover:border-primary/35">
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <div className="grid gap-1">
                      <CardTitle className="text-lg">{fish.name}</CardTitle>
                      <p className="text-xs text-muted-foreground italic">
                        {fish.latinName}
                      </p>
                    </div>
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
                      <Fish className="size-5" />
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {fish.overview}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">
                      {t(`categories.${fish.category}`)}
                    </Badge>
                    <Badge variant="outline">
                      {t(`difficulty.${fish.difficulty}`)}
                    </Badge>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                    {tCommon("learnMore")}
                    <ArrowRight className="size-3.5" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Fish}
          title={t("noResults.title")}
          description={t("noResults.description")}
        />
      )}
    </Container>
  )
}
