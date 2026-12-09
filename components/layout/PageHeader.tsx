import type { ReactNode } from "react"

import { cn } from "@/lib/utils"
import {
  PageBreadcrumbs,
  type BreadcrumbEntry,
} from "@/components/layout/PageBreadcrumbs"

interface PageHeaderProps {
  title: string
  description?: string
  descriptionClassName?: string
  breadcrumbs: BreadcrumbEntry[]
  actions?: ReactNode
  meta?: ReactNode
  compact?: boolean
  className?: string
}

export function PageHeader({
  title,
  description,
  descriptionClassName,
  breadcrumbs,
  actions,
  meta,
  compact = false,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("grid", compact ? "gap-3" : "gap-5", className)}>
      <PageBreadcrumbs items={breadcrumbs} />
      <div
        className={cn(
          "grid",
          compact
            ? "gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
            : "gap-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end"
        )}
      >
        <div className="grid gap-1.5">
          <h1
            className={cn(
              "font-semibold tracking-tight text-balance",
              compact ? "text-2xl sm:text-3xl" : "text-3xl sm:text-4xl"
            )}
          >
            {title}
          </h1>
          {description ? (
            <p
              className={cn(
                "max-w-2xl leading-relaxed text-muted-foreground",
                compact ? "text-sm" : "text-base",
                descriptionClassName
              )}
            >
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
      {meta}
    </header>
  )
}
