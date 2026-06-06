"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslations } from "use-intl";
import { useEventStream } from "@/hooks/use-event-stream";
import { Plus, Wallet, TrendingDown, TrendingUp, PieChart, PiggyBank, Eye, EyeOff, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressTrack, ProgressIndicator } from "@/components/ui/progress";
import { Progress as ProgressPrimitive } from "@base-ui/react/progress";
import { Button } from "@/components/ui/button";
import { AddExpenseDialog } from "@/components/expenses/add-expense-dialog";
import { AddIncomeDialog } from "@/components/income/add-income-dialog";
import { ScanReceiptButton } from "@/components/expenses/scan-receipt-button";
import { ExpandableSpeedDial } from "@/components/layout/expandable-speed-dial";
import { CategoryBreakdown } from "@/components/dashboard/category-breakdown";
import { CycleFilter } from "@/components/dashboard/cycle-filter";
import { DailySpendingChart } from "@/components/dashboard/charts/daily-spending-chart";
import { CategoryPieChart } from "@/components/dashboard/charts/category-pie-chart";
import type { DashboardData } from "@/types";

function formatCurrency(amount: number, currency: string) {
  const symbols: Record<string, string> = {
    MAD: "MAD",
    EUR: "€",
    USD: "$",
  };
  return `${symbols[currency] ?? currency} ${(amount || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function RecentExpensesList({ expenses, currency }: { expenses: DashboardData["recentExpenses"]; currency: string }) {
  const [showAll, setShowAll] = useState(false);
  const t = useTranslations("Dashboard");
  const display = showAll ? expenses : expenses.slice(0, 3);

  return (
    <>
      <div className="space-y-3">
        {display.map((exp) => (
          <div
            key={exp.id}
            className="flex items-center justify-between"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: exp.category?.color ?? "#6366f1" }}
              />
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">
                  {exp.description}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {exp.category?.name ?? "Uncategorized"}
                </p>
              </div>
            </div>
            <span className="text-sm font-medium shrink-0 ml-2">
              -{formatCurrency(exp.amount, currency)}
            </span>
          </div>
        ))}
      </div>
      {expenses.length > 3 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="mt-3 flex w-full items-center justify-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors md:hidden"
        >
          {showAll ? (
            <>{t("showLess")} <ChevronUp className="h-4 w-4" /></>
          ) : (
            <>{t("showAll", { count: expenses.length })} <ChevronDown className="h-4 w-4" /></>
          )}
        </button>
      )}
    </>
  );
}

const baseCapital = 21422;

export function DashboardClient({ data, currentCycle }: { data: DashboardData; currentCycle: string }) {
  const [addOpen, setAddOpen] = useState(false);
  const [addIncomeOpen, setAddIncomeOpen] = useState(false);
  const [isSavingsVisible, setIsSavingsVisible] = useState(false);
  const [scanData, setScanData] = useState<{ amount: number; description: string; date: string } | null>(null);
  const [showAllCards, setShowAllCards] = useState(false);
  const t = useTranslations("Dashboard");

  const currentMonthExpenses = useMemo(() => data.totalSpent ?? 0, [data.totalSpent]);

  const dynamicTotalSavings = useMemo(() => {
    return baseCapital + (data.totalLifetimeIncome ?? 0) - (data.totalLifetimeExpenses ?? 0);
  }, [data.totalLifetimeIncome, data.totalLifetimeExpenses]);

  const dynamicRemaining = useMemo(() => {
    return (data.currentCycleIncome ?? 0) - currentMonthExpenses;
  }, [data.currentCycleIncome, currentMonthExpenses]);

  const spentPercentage = useMemo(() => {
    if ((data.currentCycleIncome ?? 0) === 0) return 0;
    return Math.round((currentMonthExpenses / (data.currentCycleIncome ?? 0)) * 100);
  }, [currentMonthExpenses, data.currentCycleIncome]);

  const progressColor = useMemo(() => {
    if (spentPercentage >= 80) return "bg-rose-500 shadow-[0_0_10px_#f43f5e]"
    if (spentPercentage >= 50) return "bg-amber-500 shadow-[0_0_10px_#f59e0b]"
    return "bg-indigo-500 shadow-[0_0_10px_#8b5cf6]"
  }, [spentPercentage])

  const daysInCycle = useMemo(() => {
    const start = new Date(data.cycleStart);
    const end = new Date(data.cycleEnd);
    const msInDay = 1000 * 60 * 60 * 24;
    return Math.max(1, Math.floor((end.getTime() - start.getTime()) / msInDay) + 1);
  }, [data.cycleStart, data.cycleEnd]);

  const router = useRouter();
  const handleEvent = useCallback(() => {
    router.refresh();
  }, [router]);
  useEventStream(handleEvent);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end w-full mb-4 gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("subtitle")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto md:flex-nowrap md:gap-3 mt-2 md:mt-0">
          <CycleFilter currentCycle={currentCycle} />
          <div className="flex items-center gap-2 overflow-x-auto sm:gap-3">
          <ScanReceiptButton
            variant="outline"
            className="px-2 py-1 text-xs sm:px-3 sm:py-1.5 sm:text-sm"
            onScanComplete={(data) => {
              setScanData(data);
              setAddOpen(true);
            }}
          />
          <Button variant="outline" className="px-2 py-1 text-xs sm:px-3 sm:py-1.5 sm:text-sm" onClick={() => setAddIncomeOpen(true)}>
            <Plus className="mr-1 h-3 w-3 sm:mr-2 sm:h-4 sm:w-4" />
            {t("addIncome")}
          </Button>
          <Button className="px-2 py-1 text-xs sm:px-3 sm:py-1.5 sm:text-sm" onClick={() => setAddOpen(true)}>
            <Plus className="mr-1 h-3 w-3 sm:mr-2 sm:h-4 sm:w-4" />
            {t("addExpense")}
          </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t("cycleIncome")}</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg md:text-2xl font-bold">
              {formatCurrency(data.currentCycleIncome, data.currency)}
            </div>
            <p className="text-xs text-muted-foreground">
              {t("addedThisCycle")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t("totalSpent")}</CardTitle>
            <TrendingDown className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-lg md:text-2xl font-bold text-destructive">
              {formatCurrency(currentMonthExpenses, data.currency)}
            </div>
            <p className="text-xs text-muted-foreground">
              {t("thisCycle")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t("remaining")}</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-lg md:text-2xl font-bold text-green-500">
              {formatCurrency(dynamicRemaining, data.currency)}
            </div>
            <p className="text-xs text-muted-foreground">
              {t("used", { percentage: spentPercentage })}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">{t("dailyAvg")}</CardTitle>
            <PieChart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg md:text-2xl font-bold">
              {formatCurrency(data.dailyAverage, data.currency)}
            </div>
            <p className="text-xs text-muted-foreground">
              {t("perDay")}
            </p>
          </CardContent>
        </Card>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-card p-4 min-h-[300px]">
          <h3 className="text-sm font-medium mb-3">{t("dailySpending")}</h3>
          <DailySpendingChart data={data.dailyTotals} />
        </div>
        <div className="glass-card p-4 min-h-[300px]">
          <h3 className="text-sm font-medium mb-3">{t("spendingByCategory")}</h3>
          <CategoryPieChart categories={data.categoryTotals} />
        </div>
      </div>

      <div className="flex justify-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAllCards((prev) => !prev)}
          className="gap-1 text-muted-foreground"
        >
          {showAllCards ? (
            <>{t("showLess")} <ChevronUp className="h-4 w-4" /></>
          ) : (
            <>{t("showMore")} <ChevronDown className="h-4 w-4" /></>
          )}
        </Button>
      </div>

      <AnimatePresence>
        {showAllCards && (
          <motion.div
            key="extra-cards"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2 }}
          >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">{t("totalSavings")}</CardTitle>
                  <div className="flex items-center gap-1.5">
                    <PiggyBank className="h-4 w-4 text-muted-foreground" />
                    <button
                      type="button"
                      onClick={() => setIsSavingsVisible((v) => !v)}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {isSavingsVisible ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-lg md:text-2xl font-bold">
                    {isSavingsVisible
                      ? formatCurrency(dynamicTotalSavings, data.currency)
                      : "••••••"}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("currentCapital")}
                  </p>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">
            {t("budgetProgress")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <ProgressPrimitive.Root value={spentPercentage}>
            <ProgressTrack className="bg-white/10 rounded-full h-3">
              <ProgressIndicator className={`h-full rounded-full transition-all duration-500 ease-out ${progressColor}`} />
            </ProgressTrack>
          </ProgressPrimitive.Root>
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>
              {t("spent", { amount: formatCurrency(currentMonthExpenses, data.currency) })}
            </span>
            <span>{spentPercentage}%</span>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              {t("categoryBreakdown")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.categoryTotals.length > 0 ? (
              <div className="w-full overflow-x-auto">
                <CategoryBreakdown categories={data.categoryTotals} currency={data.currency} />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("noExpensesCycle")}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              {t("recentExpenses")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.recentExpenses.length > 0 ? (
              <div className="w-full overflow-x-auto">
                <RecentExpensesList expenses={data.recentExpenses} currency={data.currency} />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t("noExpensesYet")}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <AddExpenseDialog
        open={addOpen}
        onOpenChange={(open) => {
          setAddOpen(open);
          if (!open) setScanData(null);
        }}
        defaultValues={scanData ?? undefined}
        hideTrigger
      />

      <AddIncomeDialog
        open={addIncomeOpen}
        onOpenChange={setAddIncomeOpen}
        defaultAmount={data.defaultSalary}
        defaultDescription="Monthly Salary"
      />

      <ExpandableSpeedDial
        onAddExpense={() => setAddOpen(true)}
        onAddIncome={() => setAddIncomeOpen(true)}
        onScanComplete={(data) => {
          setScanData(data);
          setAddOpen(true);
        }}
      />
    </div>
  );
}
