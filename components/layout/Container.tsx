import * as React from "react"

import { cn } from "@/lib/utils"

type ContainerProps = React.ComponentProps<"div"> & {
  size?: "default" | "wide"
}

export function Container({
  className,
  size = "default",
  ...props
}: ContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-4 sm:px-6 lg:px-8",
        size === "wide" ? "max-w-[90rem]" : "max-w-7xl",
        className
      )}
      {...props}
    />
  )
}
