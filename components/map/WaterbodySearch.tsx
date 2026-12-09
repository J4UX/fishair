"use client"

import { useEffect, useId, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { Search, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { WaterBody } from "@/lib/map-data"

interface WaterbodySearchProps {
  value: string
  results: WaterBody[]
  onChange: (value: string) => void
  onSelect: (waterbody: WaterBody) => void
}

export function WaterbodySearch({
  value,
  results,
  onChange,
  onSelect,
}: WaterbodySearchProps) {
  const t = useTranslations("mapa")
  const listId = useId()
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }

    document.addEventListener("mousedown", handlePointerDown)
    return () => document.removeEventListener("mousedown", handlePointerDown)
  }, [])

  const handleSelect = (waterbody: WaterBody) => {
    onSelect(waterbody)
    setOpen(false)
    setActiveIndex(0)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setOpen(false)
      return
    }

    if (!open || results.length === 0) return

    if (event.key === "ArrowDown") {
      event.preventDefault()
      setActiveIndex((current) => (current + 1) % results.length)
    }

    if (event.key === "ArrowUp") {
      event.preventDefault()
      setActiveIndex(
        (current) => (current - 1 + results.length) % results.length
      )
    }

    if (event.key === "Enter") {
      event.preventDefault()
      const result = results[activeIndex]
      if (result) handleSelect(result)
    }
  }

  const showHint = value.trim().length > 0 && value.trim().length < 2
  const showEmpty = value.trim().length >= 2 && results.length === 0
  const dropdownOpen =
    open && (showHint || showEmpty || results.length > 0)

  return (
    <div ref={containerRef} className="relative w-full">
      <Search className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={inputRef}
        value={value}
        onChange={(event) => {
          onChange(event.target.value)
          setOpen(true)
          setActiveIndex(0)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder={t("map.searchPlaceholder")}
        aria-label={t("map.searchPlaceholder")}
        role="combobox"
        aria-expanded={dropdownOpen}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={
          dropdownOpen && results[activeIndex]
            ? `${listId}-${results[activeIndex].id}`
            : undefined
        }
        autoComplete="off"
        spellCheck={false}
        className="h-11 bg-background/95 pr-9 pl-9 shadow-lg backdrop-blur-md"
      />
      {value ? (
        <button
          type="button"
          aria-label={t("map.clearSearch")}
          onClick={() => {
            onChange("")
            setOpen(false)
            inputRef.current?.focus()
          }}
          className="absolute top-1/2 right-2 z-10 grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          <X className="size-4" />
        </button>
      ) : null}

      {dropdownOpen ? (
        <div className="absolute top-[calc(100%+0.5rem)] left-0 z-40 w-full overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-lg">
          {showHint ? (
            <p className="px-3 py-3 text-sm text-muted-foreground">
              {t("map.searchHint")}
            </p>
          ) : null}

          {showEmpty ? (
            <p className="px-3 py-3 text-sm text-muted-foreground">
              {t("map.noSearchResults")}
            </p>
          ) : null}

          {results.length > 0 ? (
            <ul
              id={listId}
              role="listbox"
              aria-label={t("map.searchPlaceholder")}
              className="max-h-80 overflow-y-auto p-1"
            >
              {results.map((waterbody, index) => (
                <li
                  key={waterbody.id}
                  id={`${listId}-${waterbody.id}`}
                  role="option"
                  aria-selected={index === activeIndex}
                >
                  <button
                    type="button"
                    onMouseDown={(event) => {
                      event.preventDefault()
                      handleSelect(waterbody)
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={cn(
                      "grid w-full cursor-pointer gap-0.5 rounded-md px-2.5 py-2 text-left select-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none",
                      index === activeIndex
                        ? "bg-secondary"
                        : "hover:bg-secondary/60"
                    )}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="truncate text-sm font-medium">
                        {waterbody.name}
                      </span>
                      <Badge variant="secondary" className="shrink-0">
                        {waterbody.biteChance}%
                      </Badge>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {t(`legend.${waterbody.type}`)} ·{" "}
                      {t(`regions.${waterbody.region}`)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
