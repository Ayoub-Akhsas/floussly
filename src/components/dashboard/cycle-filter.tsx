"use client"

import { useMemo, useRef, useState, useEffect } from "react"
import { usePathname, useRouter } from "@/lib/navigation"
import { useLocale } from "use-intl"
import { ChevronDown } from "lucide-react"

const CYCLE_DAY = 25

function getCurrentTarget() {
  const now = new Date()
  if (now.getDate() >= CYCLE_DAY) {
    return { year: now.getFullYear(), month: now.getMonth() + 1 }
  }
  return { year: now.getFullYear(), month: now.getMonth() }
}

export function CycleFilter({ currentCycle }: { currentCycle: string }) {
  const [isOpen, setIsOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  const pathname = usePathname()
  const router = useRouter()
  const locale = useLocale()

  const cycles = useMemo(() => {
    const { year: currentYear, month: currentMonth } = getCurrentTarget()
    const options: { value: string; label: string }[] = []
    const fmt = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" })

    for (let i = 0; i < 12; i++) {
      let y = currentYear
      let m = currentMonth - i
      if (m <= 0) {
        y -= 1
        m += 12
      }
      const date = new Date(y, m - 1, 1)
      const value = `${y}-${String(m).padStart(2, "0")}`
      const label = fmt.format(date)
      options.push({ value, label })
    }

    return options
  }, [locale])

  const selectedLabel = useMemo(() => {
    if (!currentCycle) return "Current Cycle"
    const match = cycles.find((c) => c.value === currentCycle)
    return match ? match.label : "Current Cycle"
  }, [currentCycle, cycles])

  const handleSelect = (value: string) => {
    setIsOpen(false)
    if (!value) {
      router.push(pathname)
    } else {
      router.push(`${pathname}?cycle=${value}`)
    }
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white/80 backdrop-blur-sm outline-none focus:border-white/30 transition-colors cursor-pointer whitespace-nowrap"
      >
        <span>{selectedLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-white/60 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="absolute top-full mt-2 w-full min-w-44 bg-[#0a0f1c]/90 backdrop-blur-md border border-white/10 rounded-lg shadow-xl z-[100] overflow-hidden">
          <button
            type="button"
            onClick={() => handleSelect("")}
            className={`w-full text-left px-4 py-2 text-sm cursor-pointer transition-colors ${
              !currentCycle
                ? "text-white bg-white/15"
                : "text-gray-300 hover:text-white hover:bg-white/10"
            }`}
          >
            Current Cycle
          </button>
          {cycles.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              onClick={() => handleSelect(value)}
              className={`w-full text-left px-4 py-2 text-sm cursor-pointer transition-colors ${
                currentCycle === value
                  ? "text-white bg-white/15"
                  : "text-gray-300 hover:text-white hover:bg-white/10"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
