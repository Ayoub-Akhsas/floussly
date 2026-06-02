import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        "animate-pulse rounded-md bg-white/5 border border-white/10 shadow-[0_0_10px_rgba(255,255,255,0.02)]",
        className,
      )}
      {...props}
    />
  )
}

export { Skeleton }
