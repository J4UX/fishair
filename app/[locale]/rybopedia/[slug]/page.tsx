import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"
import type { LucideIcon } from "lucide-react"
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  Clock,
  Egg,
  Eye,
  Fish,
  Gauge,
  Leaf,
  Ruler,
  Scale,
  Utensils,
  Waves,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Container } from "@/components/layout/Container"
import { PageHeader } from "@/components/layout/PageHeader"
import {
  getFishBySlug,
  type FishContent,
} from "@/lib/fish-data"
import { Link } from "@/src/i18n/navigation"

interface FishPageProps {
  params: Promise<{ locale: string; slug: string }>
}

function detailSections(content: FishContent) {
  return [
    { key: "habitat", title: "habitat", text: content.habitat, icon: Waves },
    { key: "behavior", title: "behavior", text: content.behavior, icon: Activity },
    { key: "fishing", title: "fishing", text: content.fishing, icon: Fish },
    { key: "season", title: "season", text: content.season, icon: CalendarDays },
    { key: "diet", title: "diet", text: content.diet, icon: Leaf },
    { key: "appearance", title: "appearance", text: content.appearance, icon: Eye },
    { key: "spawning", title: "spawning", text: content.spawning, icon: Egg },
  ] as const
}

async function getFish(slug: string) {
  return getFishBySlug(slug)
}

export async function generateMetadata({
  params,
}: FishPageProps): Promise<Metadata> {
  const { locale, slug } = await params
  const meta = await getFish(slug)
  if (!meta) return {}

  const t = await getTranslations({ locale, namespace: "rybopedia" })
  const content = t.raw(`fish.${meta.key}`) as FishContent

  return {
    title: content.name,
    description: content.overview,
    alternates: {
      canonical: `/${locale}/rybopedia/${meta.slug}`,
    },
  }
}

function KeyFact({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon
  label: string
  value: string
}) {
  return (
    <div className="grid grid-cols-[auto_1fr] items-start gap-3">
      <span className="grid size-8 place-items-center rounded-md bg-secondary text-secondary-foreground">
        <Icon className="size-4" />
      </span>
      <div className="grid gap-0.5">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="text-sm font-medium">{value}</dd>
      </div>
    </div>
  )
}

export default async function FishDetailPage({ params }: FishPageProps) {
  const { locale, slug } = await params
  const meta = await getFish(slug)

  if (!meta) {
    notFound()
  }

  const t = await getTranslations({ locale, namespace: "rybopedia" })
  const content = t.raw(`fish.${meta.key}`) as FishContent
  const sections = detailSections(content)

  return (
    <Container className="grid gap-8 py-10 sm:py-12">
      <PageHeader
        title={content.name}
        description={content.overview}
        breadcrumbs={[
          { label: t("title"), href: "/rybopedia" },
          { label: content.name },
        ]}
        actions={
          <Link href="/rybopedia">
            <Button variant="outline" size="sm" className="gap-2">
              <ArrowLeft data-icon="inline-start" />
              {t("backToList")}
            </Button>
          </Link>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="grid gap-4 sm:grid-cols-2">
          {sections.map((section) => (
            <Card
              key={section.key}
              className={section.key === "fishing" ? "sm:col-span-2" : undefined}
            >
              <CardHeader className="grid-flow-col items-center justify-start gap-3">
                <span className="grid size-9 place-items-center rounded-lg bg-secondary text-primary">
                  <section.icon className="size-4" />
                </span>
                <CardTitle>{t(`detail.${section.title}`)}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {section.text}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <aside className="grid gap-4 lg:sticky lg:top-24">
          <Card>
            <CardHeader>
              <CardTitle>{t("detail.overview")}</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4">
                <KeyFact
                  icon={Ruler}
                  label={t("detail.size")}
                  value={content.avgSize}
                />
                <KeyFact
                  icon={Scale}
                  label={t("detail.weight")}
                  value={content.maxWeight}
                />
                <KeyFact
                  icon={Utensils}
                  label={t("detail.bestBait")}
                  value={content.bestBait}
                />
                <KeyFact
                  icon={Clock}
                  label={t("detail.bestTime")}
                  value={content.bestTime}
                />
                <KeyFact
                  icon={Gauge}
                  label={t("detail.difficulty")}
                  value={t(`difficulty.${content.difficulty}`)}
                />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("detail.taxonomy")}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">
                  {t(`categories.${meta.category}`)}
                </Badge>
                <Badge variant="outline">
                  {t(`difficulty.${content.difficulty}`)}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground italic">
                {meta.latinName}
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </Container>
  )
}
