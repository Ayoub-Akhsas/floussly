"use client"

import { useMemo } from "react"
import ReactEChartsCore from "echarts-for-react/lib/core"
import * as echarts from "echarts/core"
import { LineChart } from "echarts/charts"
import { GridComponent, TooltipComponent } from "echarts/components"
import { CanvasRenderer } from "echarts/renderers"
import { useTranslations } from "use-intl"
import type { DailyTotal } from "@/types"

echarts.use([LineChart, GridComponent, TooltipComponent, CanvasRenderer])

export function DailySpendingChart({ data }: { data: DailyTotal[] }) {
  const t = useTranslations("Dashboard")

  const option = useMemo(() => ({
    backgroundColor: "transparent",
    grid: { left: 40, right: 16, top: 20, bottom: 30 },
    xAxis: {
      type: "category" as const,
      data: data.map((d) => {
        const parts = d.date.split("-")
        return `${parseInt(parts[1])}/${parseInt(parts[2])}`
      }),
      axisLine: { lineStyle: { color: "rgba(255,255,255,0.08)" } },
      axisLabel: { color: "rgba(255,255,255,0.5)", fontSize: 11 },
      splitLine: { show: false },
    },
    yAxis: {
      type: "value" as const,
      splitLine: {
        lineStyle: { color: "rgba(255,255,255,0.05)", width: 1 },
      },
      axisLabel: { color: "rgba(255,255,255,0.5)", fontSize: 11 },
      axisLine: { show: false },
      axisTick: { show: false },
    },
    tooltip: {
      trigger: "axis" as const,
      backgroundColor: "rgba(10,15,28,0.9)",
      borderColor: "rgba(255,255,255,0.1)",
      borderWidth: 1,
      textStyle: { color: "#e5e7eb", fontSize: 12 },
      formatter: (params: { name: string; value: number }[]) => {
        const p = Array.isArray(params) ? params[0] : params
        return `<strong>${p.name}</strong><br/>${t("totalSpent")}: MAD ${p.value.toFixed(2)}`
      },
    },
    series: [
      {
        type: "line" as const,
        data: data.map((d) => d.total),
        smooth: true,
        symbol: "circle",
        symbolSize: 6,
        lineStyle: { color: "#818cf8", width: 2 },
        itemStyle: { color: "#818cf8" },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: "rgba(129,140,248,0.3)" },
            { offset: 1, color: "rgba(129,140,248,0.02)" },
          ]),
        },
      },
    ],
  }), [data, t])

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-sm text-muted-foreground">
        {t("noExpensesCycle")}
      </div>
    )
  }

  return <ReactEChartsCore echarts={echarts} option={option} style={{ height: 260, width: "100%" }} notMerge />
}
