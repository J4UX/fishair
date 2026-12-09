"use client"

import Image from "next/image"

import { cn } from "@/lib/utils"
import { Link } from "@/src/i18n/navigation"

interface BrandMarkProps {
  className?: string
  textClassName?: string
  iconClassName?: string
}

export function BrandMark({
  className,
  textClassName,
  iconClassName,
}: BrandMarkProps) {
  return (
    <Link
      href="/"
      className={cn(
        "flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        className
      )}
    >
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-card",
          iconClassName
        )}
      >
        <Image
          src="/logo.jpg"
          alt="FISH.AIR"
          width={36}
          height={36}
          className="size-9 object-contain"
          priority
        />
      </span>
      <span
        className={cn(
          "text-lg font-semibold tracking-tight select-none",
          textClassName
        )}
      >
        FISH<span className="text-primary">.AIR</span>
      </span>
    </Link>
  )
}
