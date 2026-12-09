"use client"

import { Fragment } from "react"
import { useTranslations } from "next-intl"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Link } from "@/src/i18n/navigation"

export interface BreadcrumbEntry {
  label: string
  href?: string
}

interface PageBreadcrumbsProps {
  items: BreadcrumbEntry[]
  className?: string
}

export function PageBreadcrumbs({ items, className }: PageBreadcrumbsProps) {
  const t = useTranslations("nav")

  return (
    <Breadcrumb aria-label={t("breadcrumb")} className={className}>
      <BreadcrumbList className="gap-2 text-[13px]">
        <BreadcrumbItem>
          <BreadcrumbLink
            render={<Link href="/" />}
            className="text-muted-foreground hover:text-foreground"
          >
            {t("home")}
          </BreadcrumbLink>
        </BreadcrumbItem>

        {items.map((item, index) => (
          <Fragment key={`${item.label}-${index}`}>
            <BreadcrumbSeparator className="text-border" />
            <BreadcrumbItem>
              {item.href ? (
                <BreadcrumbLink
                  render={<Link href={item.href} />}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {item.label}
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage className="font-medium text-foreground">
                  {item.label}
                </BreadcrumbPage>
              )}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
