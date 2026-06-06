import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { expenses, categories, salaryConfig } from "@/lib/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { getCached } from "@/lib/redis";
import { DashboardClient } from "./dashboard-client";
import type { DashboardData, CategoryTotal } from "@/types";

const CYCLE_DAY = 25;

function computeCycle(cycleParam: string | undefined) {
  const now = new Date();
  let startDate: Date, endDate: Date;
  let cycleKey: string;
  let targetYear: number, targetMonth: number;

  if (cycleParam) {
    cycleKey = cycleParam;
    const parts = cycleParam.split("-");
    targetYear = parseInt(parts[0], 10);
    targetMonth = parseInt(parts[1], 10) - 1;

    const prevMonth = targetMonth === 0 ? 11 : targetMonth - 1;
    const prevYear = targetMonth === 0 ? targetYear - 1 : targetYear;

    startDate = new Date(Date.UTC(prevYear, prevMonth, CYCLE_DAY));
    endDate = new Date(Date.UTC(targetYear, targetMonth, CYCLE_DAY - 1, 23, 59, 59));
  } else {
    cycleKey = "current";
    if (now.getDate() >= CYCLE_DAY) {
      targetYear = now.getFullYear();
      targetMonth = now.getMonth() + 1;
      startDate = new Date(now.getFullYear(), now.getMonth(), CYCLE_DAY);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, CYCLE_DAY - 1, 23, 59, 59);
    } else {
      targetYear = now.getFullYear();
      targetMonth = now.getMonth();
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, CYCLE_DAY);
      endDate = new Date(now.getFullYear(), now.getMonth(), CYCLE_DAY - 1, 23, 59, 59);
    }
  }

  return { startDate, endDate, cycleKey, targetYear, targetMonth };
}

async function getDashboardData(
  userId: string,
  startDate: Date,
  endDate: Date,
  cycleKey: string,
): Promise<DashboardData> {
  return getCached<DashboardData>(userId, `dashboard:${cycleKey}`, async () => {
    const [cycleRows, lifetimeRows, allCategories, salaryRow] = await Promise.all([
      db
        .select()
        .from(expenses)
        .where(
          and(
            eq(expenses.userId, userId),
            sql`${expenses.date} >= ${startDate}`,
            sql`${expenses.date} <= ${endDate}`,
          ),
        )
        .orderBy(expenses.date),
      db
        .select({
          type: expenses.type,
          total: sql<number>`COALESCE(SUM(${expenses.amount}), 0)`,
        })
        .from(expenses)
        .where(eq(expenses.userId, userId))
        .groupBy(expenses.type),
      db
        .select()
        .from(categories)
        .where(eq(categories.userId, userId)),
      db
        .select()
        .from(salaryConfig)
        .where(eq(salaryConfig.userId, userId))
        .then((r) => r[0] ?? null),
    ]);

    const cycleExpenses = cycleRows.filter((r) => r.type === "expense");
    const cycleIncomes = cycleRows.filter((r) => r.type === "income");

    const totalSpent = cycleExpenses.reduce(
      (s, e) => s + Number(e.amount),
      0,
    );

    const currentCycleIncome = cycleIncomes.reduce(
      (s, e) => s + Number(e.amount),
      0,
    );

    const lifetimeExpenseTotal = Number(
      lifetimeRows.find((r) => r.type === "expense")?.total ?? 0,
    );
    const lifetimeIncomeTotal = Number(
      lifetimeRows.find((r) => r.type === "income")?.total ?? 0,
    );

    const categoryMap = new Map(allCategories.map((c) => [c.id, c]));

    const categoryTotalsMap = new Map<string, CategoryTotal>();
    for (const cat of allCategories) {
      categoryTotalsMap.set(cat.id, {
        name: cat.name,
        color: cat.color,
        icon: cat.icon,
        total: 0,
        percentage: 0,
      });
    }

    for (const exp of cycleExpenses) {
      const entry = categoryTotalsMap.get(exp.categoryId!);
      if (entry) entry.total += Number(exp.amount);
    }

    const categoryTotals: CategoryTotal[] = Array.from(
      categoryTotalsMap.values(),
    ).map((ct) => ({
      ...ct,
      percentage: totalSpent > 0 ? Math.round((ct.total / totalSpent) * 100) : 0,
    }));

    const msInDay = 1000 * 60 * 60 * 24;
    const isCurrentCycle = cycleKey === "current";
    const referenceDate = isCurrentCycle ? new Date() : endDate;
    const daysElapsed = Math.max(1, Math.floor((referenceDate.getTime() - startDate.getTime()) / msInDay) + 1);
    const dailyAverage = totalSpent / daysElapsed;

    const dailyMap = new Map<string, number>();
    for (const e of cycleExpenses) {
      const day = e.date instanceof Date
        ? e.date.toISOString().slice(0, 10)
        : new Date(e.date).toISOString().slice(0, 10);
      dailyMap.set(day, (dailyMap.get(day) ?? 0) + Number(e.amount));
    }
    const dailyTotals = Array.from(dailyMap.entries())
      .map(([date, total]) => ({ date, total: Math.round(total * 100) / 100 }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const recentExpenses = cycleExpenses.slice(-5).reverse().map((e) => {
      const cat = e.categoryId ? categoryMap.get(e.categoryId) : null;
      return {
        id: e.id,
        userId: e.userId,
        amount: Number(e.amount),
        description: e.description,
        categoryId: e.categoryId,
        type: e.type as "income" | "expense",
        date: e.date,
        createdAt: e.createdAt,
        category: cat
          ? {
              name: cat.name,
              color: cat.color,
              icon: cat.icon,
            }
          : null,
      };
    });

    return {
      totalSpent,
      currentCycleIncome,
      totalLifetimeIncome: lifetimeIncomeTotal,
      totalLifetimeExpenses: lifetimeExpenseTotal,
      categoryTotals,
      recentExpenses,
      dailyAverage: Math.round(dailyAverage * 100) / 100,
      defaultSalary: salaryRow ? Number(salaryRow.amount) : 0,
      currency: "MAD",
      cycleStart: startDate.toISOString(),
      cycleEnd: endDate.toISOString(),
      dailyTotals,
    };
  });
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ cycle?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) return null;

  const { cycle } = await searchParams;
  const { startDate, endDate, cycleKey } = computeCycle(cycle);

  const data = await getDashboardData(session.user.id, startDate, endDate, cycleKey);
  return <DashboardClient data={data} currentCycle={cycle ?? ""} />;
}