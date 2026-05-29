import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { expenses, categories, salaryConfig } from "@/lib/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { startOfMonth, endOfMonth } from "date-fns";
import { getCached } from "@/lib/redis";
import { DashboardClient } from "./dashboard-client";
import type { DashboardData, CategoryTotal } from "@/types";

async function getDashboardData(userId: string): Promise<DashboardData> {
  return getCached<DashboardData>(userId, "dashboard", async () => {
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    const salary = await db
      .select()
      .from(salaryConfig)
      .where(eq(salaryConfig.userId, userId))
      .then((r) => r[0]);

    const salaryAmount = salary ? Number(salary.amount) : 0;
    const currentSavings = salary ? Number(salary.currentSavings) : 0;
    const currency = (salary?.currency ?? "MAD") as DashboardData["currency"];

    const monthExpenses = await db
      .select()
      .from(expenses)
      .where(
        and(
          eq(expenses.userId, userId),
          sql`${expenses.date} >= ${monthStart}`,
          sql`${expenses.date} <= ${monthEnd}`,
        ),
      )
      .orderBy(expenses.date);

    const allCategories = await db
      .select()
      .from(categories)
      .where(eq(categories.userId, userId));

    const categoryMap = new Map(allCategories.map((c) => [c.id, c]));

    const totalSpent = monthExpenses.reduce(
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

    for (const exp of monthExpenses) {
      const entry = categoryTotalsMap.get(exp.categoryId);
      if (entry) entry.total += Number(exp.amount);
    }

    const categoryTotals: CategoryTotal[] = Array.from(
      categoryTotalsMap.values(),
    ).map((ct) => ({
      ...ct,
      percentage: totalSpent > 0 ? Math.round((ct.total / totalSpent) * 100) : 0,
    }));

    const daysInMonth = now.getDate();
    const dailyAverage = totalSpent / daysInMonth;

    const recentExpenses = monthExpenses.slice(-5).reverse().map((e) => {
      const cat = categoryMap.get(e.categoryId);
      return {
        id: e.id,
        userId: e.userId,
        amount: Number(e.amount),
        description: e.description,
        categoryId: e.categoryId,
        date: e.date,
        createdAt: e.createdAt,
        category: {
          name: cat?.name ?? "Unknown",
          color: cat?.color ?? "#6366f1",
          icon: cat?.icon ?? "shopping-cart",
        },
      };
    });

    return {
      salary: salaryAmount,
      currentSavings,
      totalSpent,
      remaining: Math.max(0, salaryAmount - totalSpent),
      spentPercentage:
        salaryAmount > 0
          ? Math.round((totalSpent / salaryAmount) * 100)
          : 0,
      categoryTotals,
      recentExpenses,
      dailyAverage: Math.round(dailyAverage * 100) / 100,
      currency,
    };
  });
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const data = await getDashboardData(session.user.id);
  return <DashboardClient data={data} />;
}
