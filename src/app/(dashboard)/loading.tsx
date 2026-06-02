import { Skeleton } from "@/components/ui/skeleton"

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end w-full mb-8 gap-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-32 md:h-8 md:w-36" />
          <Skeleton className="h-4 w-52" />
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
          <Skeleton className="h-9 w-[130px] shrink-0" />
          <Skeleton className="h-9 w-[130px] shrink-0" />
          <Skeleton className="h-9 w-[130px] shrink-0" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-4 rounded-xl glass-card py-4">
            <div className="flex flex-row items-center justify-between px-4 pb-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-4 rounded-full" />
            </div>
            <div className="space-y-1 px-4">
              <Skeleton className="h-7 w-28 md:h-8 md:w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-4 rounded-xl glass-card py-4">
        <div className="px-4 pb-2">
          <Skeleton className="h-4 w-32" />
        </div>
        <div className="space-y-2 px-4">
          <Skeleton className="h-3 w-full rounded-full" />
          <div className="flex justify-between">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-12" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4 rounded-xl glass-card py-4">
          <div className="px-4 pb-2">
            <Skeleton className="h-4 w-40" />
          </div>
          <div className="space-y-4 px-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <Skeleton className="h-2 w-2 shrink-0 rounded-full" />
                  <div className="min-w-0 space-y-1">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-2.5 w-16" />
                  </div>
                </div>
                <Skeleton className="h-3 w-16 shrink-0 ml-2" />
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-xl glass-card py-4">
          <div className="px-4 pb-2">
            <Skeleton className="h-4 w-40" />
          </div>
          <div className="space-y-4 px-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-4 w-4 rounded-full" />
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-4">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-3 w-12" />
                  </div>
                  <Skeleton className="h-2 w-full rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
