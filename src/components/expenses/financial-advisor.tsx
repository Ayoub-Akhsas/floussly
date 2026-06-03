"use client";

import { useState, useCallback } from "react";
import { useTranslations, useLocale } from "use-intl";
import { Sparkles, Loader2 } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function getMonthBounds() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const daysInMonth = new Date(year, now.getMonth() + 1, 0).getDate();
  return {
    from: `${year}-${month}-01`,
    to: `${year}-${month}-${String(daysInMonth).padStart(2, "0")}`,
  };
}

type AdviceResult = {
  biggestCategory: string;
  optimizationTip: string;
  savingTips: string[];
  alternativeSuggestion: string;
};

const CHART_COLORS = ["#6366f1", "#8b5cf6", "#a855f7", "#c084fc", "#d8b4fe"];

export function FinancialAdvisor() {
  const t = useTranslations("AIAnalysis");
  const locale = useLocale();
  const [advice, setAdvice] = useState<AdviceResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categoryData, setCategoryData] = useState<
    { name: string; total: number }[]
  >([]);
  const [savingsData, setSavingsData] = useState<
    { month: string; current: number; optimized: number }[]
  >([]);

  const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const handleGenerate = useCallback(async () => {
    setIsAnalyzing(true);
    setError(null);
    setAdvice(null);

    try {
      const { from, to } = getMonthBounds();
      const expenseRes = await fetch(
        `/api/expenses?from=${from}&to=${to}&limit=50`,
      );
      if (!expenseRes.ok) throw new Error(t("fetchFailed"));
      const expenseData = await expenseRes.json();
      const items = expenseData.items ?? [];

      if (items.length === 0) {
        setError(t("noExpenses"));
        setIsAnalyzing(false);
        return;
      }

      const catMap = new Map<string, number>();
      for (const e of items) {
        const name = e.category?.name ?? t("uncategorized");
        catMap.set(name, (catMap.get(name) ?? 0) + Number(e.amount));
      }
      const catChart = Array.from(catMap.entries())
        .map(([name, total]) => ({ name, total: Math.round(total) }))
        .sort((a, b) => b.total - a.total);
      setCategoryData(catChart);

      const totalSpent = catChart.reduce((s, c) => s + c.total, 0);
      const months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep"];
      const current = totalSpent;
      setSavingsData(
        months.map((m, i) => ({
          month: m,
          current: current,
          optimized: Math.round(current * (1 - 0.15 * (i / (months.length - 1)))),
        })),
      );

      const MAX_RETRIES = 3;
      const RETRY_DELAY_BASE = 2000;
      let lastError: Error | null = null;

      for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        try {
          const res = await fetch("/api/expenses/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ locale }),
          });

          if (!res.ok) {
            if (res.status === 429) {
              throw new Error(t("rateLimited"));
            }
            const err = await res.json();
            throw new Error(err.error ?? t("analyzeFailed"));
          }

          setAdvice(await res.json());
          return;
        } catch (err) {
          lastError = err instanceof Error ? err : new Error(t("somethingWentWrong"));
          const isRateLimit = lastError.message === t("rateLimited");
          if (attempt < MAX_RETRIES - 1 && !isRateLimit) {
            await delay(RETRY_DELAY_BASE * Math.pow(2, attempt));
          }
        }
      }

      throw lastError;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("somethingWentWrong"),
      );
    } finally {
      setIsAnalyzing(false);
    }
  }, [t, locale]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("subtitle")}
          </p>
        </div>
        <Button
          onClick={handleGenerate}
          disabled={isAnalyzing}
        >
          {isAnalyzing ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="mr-2 h-4 w-4" />
          )}
          {t("generateAdvice")}
        </Button>
      </div>

      {isAnalyzing && (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center gap-3 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin" />
              <p className="text-sm">{t("analyzing")}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-sm text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      {advice && categoryData.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="bg-card/80 backdrop-blur-sm border-primary/10">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-indigo-500" />
                  {t("biggestCategory")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-lg font-semibold text-indigo-400">
                  {advice.biggestCategory}
                </p>
              </CardContent>
            </Card>
            <Card className="bg-card/80 backdrop-blur-sm border-primary/10">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-purple-500" />
                  {t("optimizationTip")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {advice.optimizationTip}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="bg-card/80 backdrop-blur-sm border-primary/10">
              <CardHeader>
                <CardTitle className="text-sm font-medium">
                  {t("spendingByCategory")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryData}>
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11 }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        tickLine={false}
                        tickFormatter={(v) => `${v}`}
                      />
                      <Tooltip
                        // @ts-expect-error - recharts types
                        formatter={(value: number) => [
                          `${t("currency")} ${value?.toLocaleString() ?? 0}`,
                        ]}
                      />
                      <Bar
                        dataKey="total"
                        fill="#6366f1"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card/80 backdrop-blur-sm border-primary/10">
              <CardHeader>
                <CardTitle className="text-sm font-medium">
                  {t("monthlySavings")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={savingsData}>
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 11 }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        tickLine={false}
                        tickFormatter={(v) => `${v}`}
                      />
                      <Tooltip
                        // @ts-expect-error - recharts types
                        formatter={(value: number) => [
                          `${t("currency")} ${value?.toLocaleString() ?? 0}`,
                        ]}
                      />
                      <Line
                        type="monotone"
                        dataKey="current"
                        stroke="#64748b"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="optimized"
                        stroke="#6366f1"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-card/80 backdrop-blur-sm border-primary/10">
            <CardHeader>
              <CardTitle className="text-sm font-medium">
                {t("savingTipsTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="font-medium text-sm text-indigo-400 mb-1">
                  {t("savingTips")}
                </p>
                <ul className="list-disc pl-5 text-sm text-muted-foreground space-y-1">
                  {advice.savingTips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="font-medium text-sm text-purple-400 mb-1">
                  {t("cheaperAlternative")}
                </p>
                <p className="text-sm text-muted-foreground">
                  {advice.alternativeSuggestion}
                </p>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {!advice && !isAnalyzing && !error && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Sparkles className="h-12 w-12 mb-4 opacity-30" />
            <p className="text-lg font-medium">{t("readyTitle")}</p>
            <p className="text-sm mt-1">
              {t("readyDesc")}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
