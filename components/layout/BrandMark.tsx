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
      <Image
        src="/logo-mark.png"
        alt="FISH.AIR"
        width={36}
        height={36}
        className={cn("size-9 shrink-0 object-contain", iconClassName)}
        priority
      />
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
