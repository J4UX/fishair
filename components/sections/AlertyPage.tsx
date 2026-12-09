"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import {
  Bell,
  BellOff,
  BellRing,
  Clock,
  MapPin,
  Plus,
  Trash2,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Container } from "@/components/layout/Container"
import { PageHeader } from "@/components/layout/PageHeader"
import { EmptyState } from "@/components/shared/EmptyState"
import { StatCard } from "@/components/shared/StatCard"
import { cn } from "@/lib/utils"

type AlertStatus = "active" | "triggered" | "dismissed"
type AlertCondition = "excellent" | "good" | "moderate" | "poor"

interface Alert {
  id: string
  location: string
  species: string
  biteChance: number
  condition: AlertCondition
  status: AlertStatus
  time: string
}

const mockAlerts: Alert[] = [
  {
    id: "1",
    location: "Jezioro Śniardwy",
    species: "pike",
    biteChance: 85,
    condition: "excellent",
    status: "active",
    time: "2026-06-15 05:30",
  },
  {
    id: "2",
    location: "Wisła, Warszawa",
    species: "catfish",
    biteChance: 72,
    condition: "good",
    status: "triggered",
    time: "2026-06-15 04:00",
  },
  {
    id: "3",
    location: "Jezioro Wigry",
    species: "vendace",
    biteChance: 91,
    condition: "excellent",
    status: "active",
    time: "2026-06-15 05:00",
  },
  {
    id: "4",
    location: "Zalew Soliński",
    species: "pikeperch",
    biteChance: 78,
    condition: "good",
    status: "triggered",
    time: "2026-06-14 18:00",
  },
  {
    id: "5",
    location: "Odra, Wrocław",
    species: "asp",
    biteChance: 55,
    condition: "moderate",
    status: "dismissed",
    time: "2026-06-14 06:00",
  },
  {
    id: "6",
    location: "Jezioro Mamry",
    species: "pikeperch",
    biteChance: 83,
    condition: "excellent",
    status: "active",
    time: "2026-06-15 06:00",
  },
  {
    id: "7",
    location: "Jezioro Łebsko",
    species: "perch",
    biteChance: 68,
    condition: "good",
    status: "triggered",
    time: "2026-06-14 07:30",
  },
  {
    id: "8",
    location: "Warta, Poznań",
    species: "pike",
    biteChance: 48,
    condition: "poor",
    status: "dismissed",
    time: "2026-06-13 08:00",
  },
]

function StatusBadge({
  status,
  t,
}: {
  status: AlertStatus
  t: ReturnType<typeof useTranslations<"alerts">>
}) {
  switch (status) {
    case "active":
      return (
        <Badge variant="success">
          <BellRing data-icon="inline-start" />
          {t("statusLabels.active")}
        </Badge>
      )
    case "triggered":
      return (
        <Badge variant="warning">
          <Bell data-icon="inline-start" />
          {t("statusLabels.triggered")}
        </Badge>
      )
    case "dismissed":
      return (
        <Badge variant="outline">
          <BellOff data-icon="inline-start" />
          {t("statusLabels.dismissed")}
        </Badge>
      )
  }
}

function ConditionBadge({
  condition,
  t,
}: {
  condition: AlertCondition
  t: ReturnType<typeof useTranslations<"alerts">>
}) {
  const variants = {
    excellent: "success",
    good: "default",
    moderate: "warning",
    poor: "destructive",
  } as const

  return (
    <Badge variant={variants[condition]}>{t(`conditions.${condition}`)}</Badge>
  )
}

export function AlertyPage() {
  const t = useTranslations("alerts")
  const tCommon = useTranslations("common")
  const [tab, setTab] = useState("active")

  const filtered = mockAlerts.filter((alert) => {
    if (tab === "active") return alert.status === "active"
    if (tab === "triggered") return alert.status === "triggered"
    return true
  })

  const activeCount = mockAlerts.filter((a) => a.status === "active").length
  const triggeredCount = mockAlerts.filter(
    (a) => a.status === "triggered"
  ).length

  return (
    <Container className="grid gap-8 py-10 sm:py-12">
      <PageHeader
        title={t("title")}
        description={t("description")}
        breadcrumbs={[{ label: t("title") }]}
        actions={
          <Dialog>
            <DialogTrigger
              render={<Button className="gap-2" />}
            >
              <Plus data-icon="inline-start" />
              {t("newAlert")}
            </DialogTrigger>
            <DialogContent closeLabel={tCommon("close")}>
              <DialogHeader>
                <DialogTitle>{t("featureInDevelopmentTitle")}</DialogTitle>
                <DialogDescription>
                  {t("featureInDevelopmentDescription")}
                </DialogDescription>
              </DialogHeader>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={BellRing}
          label={t("activeAlerts")}
          value={activeCount}
        />
        <StatCard
          icon={Bell}
          label={t("table.triggered")}
          value={triggeredCount}
        />
        <StatCard
          icon={Clock}
          label={t("history")}
          value={mockAlerts.length}
        />
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border bg-muted/30 py-3">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="w-full">
              <TabsTrigger value="active" className="px-2 text-xs sm:text-sm">
                {t("activeAlerts")}
              </TabsTrigger>
              <TabsTrigger
                value="triggered"
                className="px-2 text-xs sm:text-sm"
              >
                {t("table.triggered")}
              </TabsTrigger>
              <TabsTrigger value="all" className="px-2 text-xs sm:text-sm">
                {t("history")}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <EmptyState
              icon={BellOff}
              title={t("empty.title")}
              description={t("empty.description")}
            />
          ) : (
            <>
              <div className="grid gap-3 p-4 lg:hidden">
                {filtered.map((alert) => (
                  <Card key={alert.id} size="sm" className="shadow-none">
                    <CardHeader className="grid gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="grid gap-1">
                          <CardTitle className="flex items-center gap-1.5 text-sm">
                            <MapPin className="size-4 text-muted-foreground" />
                            {alert.location}
                          </CardTitle>
                          <p className="text-xs text-muted-foreground">
                            {alert.time}
                          </p>
                        </div>
                        <StatusBadge status={alert.status} t={t} />
                      </div>
                    </CardHeader>
                    <CardContent className="grid gap-3">
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="grid gap-0.5">
                          <span className="text-xs text-muted-foreground">
                            {t("table.species")}
                          </span>
                          <span className="font-medium">
                            {t(`species.${alert.species}`)}
                          </span>
                        </div>
                        <div className="grid gap-0.5">
                          <span className="text-xs text-muted-foreground">
                            {t("table.condition")}
                          </span>
                          <ConditionBadge
                            condition={alert.condition}
                            t={t}
                          />
                        </div>
                      </div>
                      <div className="grid gap-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            {t("table.biteChance")}
                          </span>
                          <span className="font-medium">
                            {alert.biteChance}%
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${alert.biteChance}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`${t("table.delete")} ${alert.location}`}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div className="hidden w-full max-w-full min-w-0 overflow-x-auto lg:block">
                <table className="w-full whitespace-nowrap text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30 text-left text-xs text-muted-foreground">
                      <th className="px-4 py-3 font-medium">
                        {t("table.location")}
                      </th>
                      <th className="px-4 py-3 font-medium">
                        {t("table.species")}
                      </th>
                      <th className="px-4 py-3 font-medium">
                        {t("table.biteChance")}
                      </th>
                      <th className="px-4 py-3 font-medium">
                        {t("table.condition")}
                      </th>
                      <th className="px-4 py-3 font-medium">
                        {t("table.time")}
                      </th>
                      <th className="px-4 py-3 font-medium">
                        {t("table.status")}
                      </th>
                      <th className="px-4 py-3">
                        <span className="sr-only">{t("table.actions")}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((alert) => (
                      <tr
                        key={alert.id}
                        className={cn(
                          "border-b border-border text-sm transition-colors last:border-0 hover:bg-muted/40"
                        )}
                      >
                        <td className="px-4 py-3.5">
                          <span className="flex items-center gap-2 font-medium">
                            <MapPin className="size-4 text-muted-foreground" />
                            {alert.location}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          {t(`species.${alert.species}`)}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="flex items-center gap-3">
                            <span className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                              <span
                                className="block h-full rounded-full bg-primary"
                                style={{ width: `${alert.biteChance}%` }}
                              />
                            </span>
                            <span className="font-medium">
                              {alert.biteChance}%
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <ConditionBadge
                            condition={alert.condition}
                            t={t}
                          />
                        </td>
                        <td className="px-4 py-3.5 text-muted-foreground">
                          {alert.time}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={alert.status} t={t} />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`${t("table.delete")} ${alert.location}`}
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </Container>
  )
}
