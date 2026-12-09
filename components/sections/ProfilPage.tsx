"use client"

import { useTranslations } from "next-intl"
import { Edit3, Fish, Star, Target, Trophy } from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Container } from "@/components/layout/Container"
import { PageHeader } from "@/components/layout/PageHeader"
import { StatCard } from "@/components/shared/StatCard"

export function ProfilPage() {
  const t = useTranslations("profile")

  return (
    <Container className="grid gap-8 py-10 sm:py-12">
      <PageHeader
        title={t("title")}
        description={t("description")}
        breadcrumbs={[{ label: t("title") }]}
        actions={
          <Button variant="outline" size="sm" className="gap-2">
            <Edit3 data-icon="inline-start" />
            {t("editProfile")}
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="h-24 bg-primary sm:h-28" />
        <CardContent className="grid gap-5 py-6 sm:grid-cols-[auto_1fr_auto] sm:items-center">
          <Avatar className="size-20 border-4 border-card shadow-sm">
            <AvatarFallback className="bg-secondary text-2xl font-semibold text-secondary-foreground">
              JK
            </AvatarFallback>
          </Avatar>
          <div className="grid gap-1">
            <h2 className="text-xl font-semibold tracking-tight">
              Jan Kowalski
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("profileSubtitle")}
            </p>
          </div>
          <Badge variant="secondary" className="justify-self-start sm:justify-self-end">
            {t("experience.intermediate")}
          </Badge>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          icon={Fish}
          label={t("stats.totalCatches")}
          value="247"
        />
        <StatCard
          icon={Target}
          label={t("stats.speciesCount")}
          value="18"
        />
        <StatCard
          icon={Trophy}
          label={t("stats.biggestCatch")}
          value="12,4 kg"
        />
        <StatCard
          icon={Star}
          label={t("stats.favoriteSpot")}
          value="Śniardwy"
        />
      </div>

      <Tabs defaultValue="info" className="min-w-0 gap-5">
        <TabsList className="w-full">
          <TabsTrigger value="info" className="px-2 text-xs sm:text-sm">
            {t("personalInfo")}
          </TabsTrigger>
          <TabsTrigger
            value="preferences"
            className="px-2 text-xs sm:text-sm"
          >
            {t("fishingPreferences")}
          </TabsTrigger>
          <TabsTrigger value="settings" className="px-2 text-xs sm:text-sm">
            {t("settings")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="info">
          <Card>
            <CardHeader>
              <CardTitle>{t("personalInfo")}</CardTitle>
              <CardDescription>{t("personalInfoDescription")}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <label className="text-sm font-medium">
                    {t("fields.name")}
                  </label>
                  <Input value="Jan Kowalski" readOnly />
                </div>
                <div className="grid gap-1.5">
                  <label className="text-sm font-medium">
                    {t("fields.email")}
                  </label>
                  <Input value="jan.kowalski@email.pl" readOnly />
                </div>
                <div className="grid gap-1.5">
                  <label className="text-sm font-medium">
                    {t("fields.phone")}
                  </label>
                  <Input value="+48 123 456 789" readOnly />
                </div>
                <div className="grid gap-1.5">
                  <label className="text-sm font-medium">
                    {t("fields.location")}
                  </label>
                  <Input value="Warszawa, Mazowieckie" readOnly />
                </div>
              </div>
              <div className="grid gap-1.5">
                <label className="text-sm font-medium">
                  {t("fields.experience")}
                </label>
                <Input value={t("experience.intermediate")} readOnly />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferences">
          <Card>
            <CardHeader>
              <CardTitle>{t("fishingPreferences")}</CardTitle>
              <CardDescription>
                {t("preferencesDescription")}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6">
              <div className="grid gap-2">
                <label className="text-sm font-medium">
                  {t("fields.preferredSpecies")}
                </label>
                <div className="flex flex-wrap gap-2">
                  {(t.raw("preferredSpecies") as string[]).map((species) => (
                    <Badge key={species} variant="secondary">
                      {species}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">
                  {t("fields.preferredWaterType")}
                </label>
                <div className="flex flex-wrap gap-2">
                  {(t.raw("preferredWaterTypes") as string[]).map((water) => (
                    <Badge key={water} variant="outline">
                      {water}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>{t("settings")}</CardTitle>
              <CardDescription>{t("settingsDescription")}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3">
              <div className="grid gap-3 rounded-lg border border-border p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <div className="grid gap-0.5">
                  <p className="text-sm font-medium">
                    {t("fields.notifications")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("notificationsDescription")}
                  </p>
                </div>
                <Badge variant="success" className="justify-self-start sm:justify-self-end">
                  {t("notificationsEnabled")}
                </Badge>
              </div>

              <div className="grid gap-3 rounded-lg border border-border p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <div className="grid gap-0.5">
                  <p className="text-sm font-medium">{t("fields.language")}</p>
                  <p className="text-sm text-muted-foreground">
                    {t("languageDescription")}
                  </p>
                </div>
                <Badge variant="secondary" className="justify-self-start sm:justify-self-end">
                  Polski
                </Badge>
              </div>

              <div className="grid gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <div className="grid gap-0.5">
                  <p className="text-sm font-medium text-destructive">
                    {t("deleteAccount")}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t("deleteAccountDescription")}
                  </p>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  className="justify-self-start sm:justify-self-end"
                >
                  {t("delete")}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </Container>
  )
}
