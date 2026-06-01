import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { expenses, categories, salaryConfig } from "@/lib/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { getCached } from "@/lib/redis";
import { DashboardClient } from "./dashboard-client";
import type { DashboardData, CategoryTotal } from "@/types";

const CYCLE_DAY = 25;

async function getDashboardData(userId: string): Promise<DashboardData> {
  return getCached<DashboardData>(userId, "dashboard", async () => {
    const now = new Date();
    let cycleStart: Date, cycleEnd: Date;

    if (now.getDate() >= CYCLE_DAY) {
      cycleStart = new Date(now.getFullYear(), now.getMonth(), CYCLE_DAY);
      cycleEnd = new Date(now.getFullYear(), now.getMonth() + 1, CYCLE_DAY - 1, 23, 59, 59);
    } else {
      cycleStart = new Date(now.getFullYear(), now.getMonth() - 1, CYCLE_DAY);
      cycleEnd = new Date(now.getFullYear(), now.getMonth(), CYCLE_DAY - 1, 23, 59, 59);
    }

    const cycleExpenses = await db
      .select()
      .from(expenses)
      .where(
        and(
          eq(expenses.userId, userId),
          eq(expenses.type, "expense"),
          sql`${expenses.date} >= ${cycleStart}`,
          sql`${expenses.date} <= ${cycleEnd}`,
        ),
      )
      .orderBy(expenses.date);

    const cycleIncomes = await db
      .select()
      .from(expenses)
      .where(
        and(
          eq(expenses.userId, userId),
          eq(expenses.type, "income"),
          sql`${expenses.date} >= ${cycleStart}`,
          sql`${expenses.date} <= ${cycleEnd}`,
        ),
      );

    const allExpenses = await db
      .select()
      .from(expenses)
      .where(
        and(eq(expenses.userId, userId), eq(expenses.type, "expense")),
      );

    const allIncomes = await db
      .select()
      .from(expenses)
      .where(
        and(eq(expenses.userId, userId), eq(expenses.type, "income")),
      );

    const allCategories = await db
      .select()
      .from(categories)
      .where(eq(categories.userId, userId));

    const salaryRow = await db
      .select()
      .from(salaryConfig)
      .where(eq(salaryConfig.userId, userId))
      .then((rows) => rows[0] ?? null);

    const categoryMap = new Map(allCategories.map((c) => [c.id, c]));

    const totalSpent = cycleExpenses.reduce(
      (sum, e) => sum + Number(e.amount),
      0,
    );

    const currentCycleIncome = cycleIncomes.reduce(
      (sum, e) => sum + Number(e.amount),
      0,
    );

    const totalLifetimeExpenses = allExpenses.reduce(
      (sum, e) => sum + Number(e.amount),
      0,
    );

    const totalLifetimeIncome = allIncomes.reduce(
      (sum, e) => sum + Number(e.amount),
      0,
    );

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
    const daysElapsed = Math.max(1, Math.floor((now.getTime() - cycleStart.getTime()) / msInDay) + 1);
    const dailyAverage = totalSpent / daysElapsed;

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
      totalLifetimeIncome,
      totalLifetimeExpenses,
      categoryTotals,
      recentExpenses,
      dailyAverage: Math.round(dailyAverage * 100) / 100,
      defaultSalary: salaryRow ? Number(salaryRow.amount) : 0,
      currency: "MAD",
    };
  });
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const data = await getDashboardData(session.user.id);
  return <DashboardClient data={data} />;
}
