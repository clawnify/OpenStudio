import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

// One shape for every control: 28px high, 8px radius. One ink action per
// screen (default); white raised secondaries; ghost for quiet row actions.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-sm text-sm font-medium whitespace-nowrap transition-colors outline-none select-none cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-solid hover:bg-primary-hover",
        outline: "bg-surface text-foreground shadow-raised hover:bg-surface-sunken aria-expanded:bg-surface-sunken",
        secondary: "bg-surface text-foreground shadow-raised hover:bg-surface-sunken aria-expanded:bg-surface-sunken",
        ghost: "text-muted hover:bg-surface-sunken hover:text-foreground aria-expanded:bg-surface-sunken aria-expanded:text-foreground",
        destructive: "bg-danger-tint text-danger hover:bg-danger-solid hover:text-primary-foreground",
        link: "text-foreground underline decoration-border underline-offset-2 hover:decoration-foreground",
      },
      size: {
        default: "h-7 px-2.5 has-[>svg:first-child]:pl-2",
        xs: "h-6 gap-1 px-1.5 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-7 px-2",
        lg: "h-8 px-3",
        icon: "size-7",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-7",
        "icon-lg": "size-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
