"use client"

import { useMemo } from "react"
import ReactEChartsCore from "echarts-for-react/lib/core"
import * as echarts from "echarts/core"
import { PieChart } from "echarts/charts"
import { TooltipComponent, LegendComponent } from "echarts/components"
import { CanvasRenderer } from "echarts/renderers"
import { useTranslations } from "use-intl"
import type { CategoryTotal } from "@/types"

echarts.use([PieChart, TooltipComponent, LegendComponent, CanvasRenderer])

export function CategoryPieChart({ categories }: { categories: CategoryTotal[] }) {
  const t = useTranslations("Dashboard")

  const option = useMemo(() => {
    const filtered = categories.filter((c) => c.total > 0)

    return {
      backgroundColor: "transparent",
      color: ["#8b5cf6", "#ec4899", "#14b8a6", "#f59e0b", "#3b82f6", "#10b981", "#f43f5e"],
      tooltip: {
        trigger: "item" as const,
        backgroundColor: "rgba(10,15,28,0.9)",
        borderColor: "rgba(255,255,255,0.1)",
        borderWidth: 1,
        textStyle: { color: "#e5e7eb", fontSize: 12 },
        formatter: (params: { name: string; value: number; percent: number }) =>
          `<strong>${params.name}</strong><br/>MAD ${params.value.toFixed(2)} (${params.percent}%)`,
      },
      legend: {
        bottom: 0,
        left: "center",
        textStyle: { color: "rgba(255,255,255,0.6)", fontSize: 12 },
        itemWidth: 10,
        itemHeight: 10,
      },
      series: [
        {
          type: "pie" as const,
          radius: ["40%", "70%"],
          center: ["50%", "45%"],
          avoidLabelOverlap: true,
          itemStyle: {
            borderWidth: 0,
          },
          label: { show: false },
          emphasis: {
            label: { show: true, fontSize: 13, fontWeight: "bold", color: "#fff" },
            itemStyle: { shadowBlur: 10, shadowColor: "rgba(0,0,0,0.3)" },
          },
          data: filtered.map((c) => ({
            name: c.name,
            value: c.total,
          })),
        },
      ],
    }
  }, [categories])

  const filtered = categories.filter((c) => c.total > 0)

  if (filtered.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-sm text-muted-foreground">
        {t("noExpensesCycle")}
      </div>
    )
  }

  return <ReactEChartsCore echarts={echarts} option={option} style={{ height: 260, width: "100%" }} notMerge />
}
