"use client"

import { useTranslations } from "next-intl"

import { Container } from "@/components/layout/Container"
import { BrandMark } from "@/components/layout/BrandMark"
import { Link, usePathname } from "@/src/i18n/navigation"

const productLinks = [
  { key: "map", href: "/mapa" },
  { key: "alerts", href: "/alerty" },
  { key: "rybopedia", href: "/rybopedia" },
  { key: "profile", href: "/profil" },
] as const

export function Footer() {
  const t = useTranslations("footer")
  const tNav = useTranslations("nav")
  const tCommon = useTranslations("common")
  const pathname = usePathname()

  // The map page is a fullscreen canvas below the header.
  if (pathname.startsWith("/mapa")) return null

  return (
    <footer className="border-t border-border bg-secondary/30">
      <Container className="grid gap-10 py-12 lg:grid-cols-[1.8fr_1fr_1fr]">
        <div className="grid content-start gap-4">
          <BrandMark />
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            {t("about")}
          </p>
        </div>

        <div className="grid content-start gap-3">
          <h3 className="text-sm font-semibold">{t("quickLinks")}</h3>
          <ul className="grid gap-2">
            {productLinks.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="select-none text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {tNav(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid content-start gap-3">
          <h3 className="text-sm font-semibold">{t("contact")}</h3>
          <ul className="grid gap-2">
            <li>
              <a
                href="mailto:kontakt@fishair.pl"
                className="select-none text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                kontakt@fishair.pl
              </a>
            </li>
            <li>
              <Link
                href="/"
                className="select-none text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {t("privacy")}
              </Link>
            </li>
            <li>
              <Link
                href="/"
                className="select-none text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {t("terms")}
              </Link>
            </li>
          </ul>
        </div>
      </Container>

      <div className="border-t border-border">
        <Container className="grid gap-2 py-5 sm:grid-cols-2 sm:items-center">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} FISH.AIR. {t("rights")}
          </p>
          <p className="text-xs text-muted-foreground sm:text-right">
            {tCommon("siteDescription")}
          </p>
        </Container>
      </div>
    </footer>
  )
}
