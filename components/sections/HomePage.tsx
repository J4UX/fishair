"use client"

import { useTranslations } from "next-intl"
import Image from "next/image"
import {
  ArrowDown,
  ArrowRight,
  Bell,
  BookOpen,
  Fish,
  Map,
  Star,
  TrendingUp,
} from "lucide-react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Container } from "@/components/layout/Container"
import { Link } from "@/src/i18n/navigation"

const featureIcons = {
  map: Map,
  alerts: Bell,
  rybopedia: BookOpen,
  forecast: TrendingUp,
} as const

const teamKeys = ["konstancja", "maria", "olga", "aleksander"] as const

export function HomePage() {
  const t = useTranslations("home")

  return (
    <>
      <section className="relative isolate min-h-[calc(100dvh-4rem)] overflow-hidden bg-foreground">
        <video
          className="absolute inset-0 h-full w-full object-cover"
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          aria-hidden="true"
          src="/hero-video.mp4"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/35"
        />

        <Container className="relative grid min-h-[calc(100dvh-4rem)] content-end gap-10 pt-28 pb-10 sm:pb-14">
          <div className="grid max-w-4xl gap-6">
            <h1 className="text-4xl font-semibold tracking-tight text-balance text-white sm:text-6xl lg:text-7xl">
              {t("hero.title")}
            </h1>
            <p className="max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">
              {t("hero.subtitle")}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/mapa">
                <Button
                  size="lg"
                  className="w-full gap-2 bg-white text-foreground hover:bg-white/90 sm:w-auto"
                >
                  {t("hero.cta")}
                  <ArrowRight data-icon="inline-end" />
                </Button>
              </Link>
              <Button
                variant="outline"
                size="lg"
                className="w-full border-white/30 bg-white/5 text-white hover:border-white/50 hover:bg-white/10 hover:text-white sm:w-auto"
                onClick={() =>
                  document
                    .getElementById("features")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
              >
                {t("hero.secondaryCta")}
              </Button>
            </div>
          </div>

          <div className="flex items-end justify-end gap-6">
            <div className="flex items-center gap-3 text-white/60">
              <span className="text-xs">{t("hero.scroll")}</span>
              <span className="grid size-9 place-items-center rounded-full border border-white/30">
                <ArrowDown className="size-4" />
              </span>
            </div>
          </div>
        </Container>
      </section>

      <section id="features" className="border-b border-border py-16 sm:py-20">
        <Container className="grid gap-10">
          <div className="grid gap-4 lg:grid-cols-2 lg:items-end">
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {t("features.title")}
            </h2>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground lg:justify-self-end">
              {t("features.description")}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(Object.keys(featureIcons) as Array<keyof typeof featureIcons>).map(
              (key) => {
                const Icon = featureIcons[key]
                const item = t.raw(`features.items.${key}`)
                return (
                  <Card
                    key={key}
                    className="h-full shadow-none transition-colors hover:border-primary/30"
                  >
                    <CardHeader className="gap-3">
                      <span className="grid size-11 place-items-center rounded-lg bg-secondary text-primary">
                        <Icon className="size-5" />
                      </span>
                      <CardTitle>{item.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </CardContent>
                  </Card>
                )
              }
            )}
          </div>
        </Container>
      </section>

      <section className="border-b border-border bg-muted/30 py-16 sm:py-20">
        <Container className="grid gap-10">
          <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {t("reviews.title")}
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            {(
              t.raw("reviews.items") as Array<{
                name: string
                role: string
                text: string
              }>
            ).map((review) => (
              <Card key={review.name} className="h-full shadow-none">
                <CardContent className="grid h-full grid-rows-[auto_1fr_auto] gap-5">
                  <div className="flex gap-1" aria-hidden="true">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star
                        key={index}
                        className="size-4 fill-primary text-primary"
                      />
                    ))}
                  </div>
                  <blockquote className="text-sm leading-relaxed text-foreground">
                    &ldquo;{review.text}&rdquo;
                  </blockquote>
                  <div className="flex items-center gap-3 border-t border-border pt-4">
                    <Avatar className="size-9">
                      <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">
                        {review.name
                          .split(" ")
                          .map((part) => part[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid gap-0.5">
                      <p className="text-sm font-medium">{review.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {review.role}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-b border-border py-16 sm:py-20">
        <Container className="grid gap-10">
          <div className="grid gap-4 lg:grid-cols-2 lg:items-end">
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {t("team.title")}
            </h2>
            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground lg:justify-self-end">
              {t("team.description")}
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div className="overflow-hidden rounded-2xl border border-border bg-card">
              <Image
                src="/team.jpg"
                alt={t("team.imageAlt")}
                width={1500}
                height={2000}
                className="aspect-[4/5] h-full w-full object-cover"
              />
            </div>

            <div className="grid grid-cols-2 gap-x-6 gap-y-10">
              {teamKeys.map((key) => {
                const member = t.raw(`team.members.${key}`)
                const initials = (member.name as string)
                  .split(" ")
                  .map((part: string) => part[0])
                  .join("")
                return (
                  <div
                    key={key}
                    className="grid justify-items-center gap-3 text-center"
                  >
                    <Avatar className="size-20 ring-1 ring-border ring-offset-4 ring-offset-background">
                      <AvatarFallback className="bg-secondary text-xl font-semibold text-secondary-foreground">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid gap-1">
                      <h3 className="text-sm font-semibold">{member.name}</h3>
                      {member.role ? (
                        <p className="text-xs text-muted-foreground">
                          {member.role}
                        </p>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </Container>
      </section>

      <section className="bg-primary py-16 sm:py-20">
        <Container className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="grid gap-3">
            <h2 className="text-3xl font-semibold tracking-tight text-primary-foreground sm:text-4xl">
              {t("cta.title")}
            </h2>
            <p className="max-w-2xl text-base leading-relaxed text-primary-foreground/75">
              {t("cta.description")}
            </p>
          </div>
          <Link href="/mapa">
            <Button
              size="lg"
              variant="secondary"
              className="w-full gap-2 bg-background text-foreground hover:bg-background/90 sm:w-auto"
            >
              <Fish data-icon="inline-start" />
              {t("cta.button")}
            </Button>
          </Link>
        </Container>
      </section>
    </>
  )
}
