import * as React from "react"
import * as ScrollAreaPrimitive from "@radix-ui/react-scroll-area"

import { cn } from "@/lib/utils"

// The Radix viewport writes its <style> element again on every render, and that makes the browser recalculate the
// styles of the whole page. The market renders with every game tick, so the frame stays out of those renders: only
// the content below it updates, through the context.
const ScrollAreaContent = React.createContext<React.ReactNode>(null)
const ScrollAreaSlot = () => <>{React.useContext(ScrollAreaContent)}</>

type ScrollAreaProps = React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.Root>

const ScrollAreaFrame = React.memo(React.forwardRef<
  React.ElementRef<typeof ScrollAreaPrimitive.Root>,
  Omit<ScrollAreaProps, "children">
>(({ className, ...props }, ref) => (
  <ScrollAreaPrimitive.Root
    ref={ref}
    className={cn("relative overflow-hidden", className)}
    {...props}
  >
    <ScrollAreaPrimitive.Viewport className="h-full w-full rounded-[inherit]">
      <ScrollAreaSlot />
    </ScrollAreaPrimitive.Viewport>
    <ScrollBar />
    <ScrollAreaPrimitive.Corner />
  </ScrollAreaPrimitive.Root>
)))
ScrollAreaFrame.displayName = "ScrollAreaFrame"

const ScrollArea = React.forwardRef<React.ElementRef<typeof ScrollAreaPrimitive.Root>, ScrollAreaProps>(
  ({ children, ...props }, ref) => (
    <ScrollAreaContent.Provider value={children}>
      <ScrollAreaFrame ref={ref} {...props} />
    </ScrollAreaContent.Provider>
  )
)
ScrollArea.displayName = ScrollAreaPrimitive.Root.displayName

const ScrollBar = React.forwardRef<
  React.ElementRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>,
  React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>
>(({ className, orientation = "vertical", ...props }, ref) => (
  <ScrollAreaPrimitive.ScrollAreaScrollbar
    ref={ref}
    orientation={orientation}
    className={cn(
      "flex touch-none select-none bg-transparent transition-colors",
      orientation === "vertical" &&
        "h-full w-2 p-[2px]",
      orientation === "horizontal" &&
        "h-2 flex-col p-[2px]",
      className
    )}
    {...props}
  >
    <ScrollAreaPrimitive.ScrollAreaThumb className="relative flex-1 rounded-full bg-border" />
  </ScrollAreaPrimitive.ScrollAreaScrollbar>
))
ScrollBar.displayName = ScrollAreaPrimitive.ScrollAreaScrollbar.displayName

export { ScrollArea, ScrollBar }
