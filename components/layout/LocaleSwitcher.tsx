"use client"

import { startTransition } from "react"
import { useLocale, useTranslations } from "next-intl"
import { Check, Globe } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { usePathname, useRouter } from "@/src/i18n/navigation"

export function LocaleSwitcher() {
  const locale = useLocale()
  const t = useTranslations("common")
  const pathname = usePathname()
  const router = useRouter()

  const switchLocale = (nextLocale: "pl" | "en") => {
    startTransition(() => {
      router.replace(pathname, { locale: nextLocale })
    })
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 px-2.5"
            aria-label={t("language")}
          />
        }
      >
        <Globe className="size-3.5" />
        <span className="text-xs font-semibold uppercase">{locale}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuItem onClick={() => switchLocale("pl")}>
          <Check
            className={locale === "pl" ? "size-3.5" : "size-3.5 opacity-0"}
          />
          {t("polish")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => switchLocale("en")}>
          <Check
            className={locale === "en" ? "size-3.5" : "size-3.5 opacity-0"}
          />
          {t("english")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
