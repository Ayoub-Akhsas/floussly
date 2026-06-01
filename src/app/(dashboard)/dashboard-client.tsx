"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Wallet, TrendingDown, TrendingUp, PieChart, PiggyBank, Eye, EyeOff, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { AddExpenseDialog } from "@/components/expenses/add-expense-dialog";
import { ScanReceiptButton } from "@/components/expenses/scan-receipt-button";
import { ExpandableSpeedDial } from "@/components/layout/expandable-speed-dial";
import { CategoryBreakdown } from "@/components/dashboard/category-breakdown";
import type { DashboardData } from "@/types";

function formatCurrency(amount: number, currency: string) {
  const symbols: Record<string, string> = {
    MAD: "MAD",
    EUR: "€",
    USD: "$",
  };
  return `${symbols[currency] ?? currency} ${amount.toLocaleString()}`;
}

export function DashboardClient({ data }: { data: DashboardData }) {
  const [addOpen, setAddOpen] = useState(false);
  const [isSavingsVisible, setIsSavingsVisible] = useState(false);
  const [scanData, setScanData] = useState<{ amount: number; description: string; date: string } | null>(null);
  const [showAllCards, setShowAllCards] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start mb-8 w-full gap-4 pt-10 md:pt-0">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Your monthly spending overview
          </p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto mt-2 md:mt-10 overflow-x-auto pb-2 md:pb-0">
          <ScanReceiptButton
            variant="outline"
            onScanComplete={(data) => {
              setScanData(data);
              setAddOpen(true);
            }}
          />
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Expense
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Monthly Salary</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold">
              {data.salary > 0
                ? formatCurrency(data.salary, data.currency)
                : "Not set"}
            </div>
            <p className="text-xs text-muted-foreground">
              {data.salary === 0 && "Configure in settings"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
            <TrendingDown className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold text-destructive">
              {formatCurrency(data.totalSpent, data.currency)}
            </div>
            <p className="text-xs text-muted-foreground">
              This month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Remaining</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold text-green-500">
              {formatCurrency(data.remaining, data.currency)}
            </div>
            <p className="text-xs text-muted-foreground">
              {data.spentPercentage}% used
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Daily Avg</CardTitle>
            <PieChart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xl md:text-2xl font-bold">
              {formatCurrency(data.dailyAverage, data.currency)}
            </div>
            <p className="text-xs text-muted-foreground">
              Per day this month
            </p>
          </CardContent>
        </Card>

      </div>

      <div className="flex justify-center">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAllCards((prev) => !prev)}
          className="gap-1 text-muted-foreground"
        >
          {showAllCards ? (
            <>Show Less <ChevronUp className="h-4 w-4" /></>
          ) : (
            <>Show More <ChevronDown className="h-4 w-4" /></>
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
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">Total Savings</CardTitle>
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
                  <div className="text-xl md:text-2xl font-bold">
                    {isSavingsVisible
                      ? formatCurrency(data.currentSavings, data.currency)
                      : "••••••"}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Current capital
                  </p>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {data.salary > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Budget Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Progress value={data.spentPercentage} className="h-3" />
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>
                {formatCurrency(data.totalSpent, data.currency)} spent
              </span>
              <span>{data.spentPercentage}%</span>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              Category Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.categoryTotals.length > 0 ? (
              <CategoryBreakdown categories={data.categoryTotals} currency={data.currency} />
            ) : (
              <p className="text-sm text-muted-foreground">
                No expenses this month. Add your first expense!
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              Recent Expenses
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.recentExpenses.length > 0 ? (
              <div className="space-y-3">
                {data.recentExpenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: exp.category.color }}
                      />
                      <div>
                        <p className="text-sm font-medium">
                          {exp.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {exp.category.name}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-medium">
                      -{formatCurrency(exp.amount, data.currency)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No expenses yet. Click "Add Expense" to get started.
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

      <ExpandableSpeedDial
        onAddExpense={() => setAddOpen(true)}
        onScanComplete={(data) => {
          setScanData(data);
          setAddOpen(true);
        }}
      />
    </div>
  );
}
