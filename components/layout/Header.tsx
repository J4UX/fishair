"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Menu } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { BrandMark } from "@/components/layout/BrandMark"
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher"
import { Link, usePathname } from "@/src/i18n/navigation"
import { cn } from "@/lib/utils"

const navItems = [
  { key: "home", href: "/" },
  { key: "map", href: "/mapa" },
  { key: "alerts", href: "/alerty" },
  { key: "rybopedia", href: "/rybopedia" },
  { key: "profile", href: "/profil" },
] as const

export function Header() {
  const t = useTranslations("nav")
  const tCommon = useTranslations("common")
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href)

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/90 backdrop-blur-md">
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <BrandMark />

        <nav
          className="hidden h-full items-center justify-center gap-1 md:flex"
          aria-label={t("mainNavigation")}
        >
          {navItems.map((item) => {
            const active = isActive(item.href)
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-full select-none items-center rounded-md px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t(item.key)}
                {active ? (
                  <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary" />
                ) : null}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center justify-end gap-2">
          <div className="hidden sm:block">
            <LocaleSwitcher />
          </div>

          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  className="md:hidden"
                  aria-label={t("menu")}
                />
              }
            >
              <Menu />
            </SheetTrigger>
            <SheetContent
              side="right"
              closeLabel={tCommon("close")}
              className="w-[300px] p-0"
            >
              <div className="grid gap-6 p-5">
                <BrandMark className="pr-10" />
                <nav className="grid gap-1" aria-label={t("mainNavigation")}>
                  {navItems.map((item) => {
                    const active = isActive(item.href)
                    return (
                      <Link
                        key={item.key}
                        href={item.href}
                        onClick={() => setIsOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex select-none items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                          active
                            ? "bg-secondary text-foreground"
                            : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                        )}
                      >
                        {t(item.key)}
                      </Link>
                    )
                  })}
                </nav>
                <div className="grid gap-2 border-t border-border pt-4 sm:hidden">
                  <p className="text-xs font-medium text-muted-foreground">
                    {t("language")}
                  </p>
                  <LocaleSwitcher />
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
