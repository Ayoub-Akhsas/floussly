import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { expenses, categories, salaryConfig } from "@/lib/db/schema";
import { eq, and, sql, desc, asc } from "drizzle-orm";
import { invalidateCache } from "@/lib/redis";
import { publishEvent } from "@/lib/event-bus";
import { startOfMonth, endOfMonth } from "date-fns";
import { revalidatePath } from "next/cache";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");

  if (type === "categories") {
    const cats = await db
      .select()
      .from(categories)
      .where(eq(categories.userId, session.user.id));
    return NextResponse.json(cats);
  }

  if (type === "analytics") {
    const allExpenses = await db
      .select()
      .from(expenses)
      .where(
        and(
          eq(expenses.userId, session.user.id),
          eq(expenses.type, "expense"),
        ),
      )
      .orderBy(expenses.date);

    const allCategories = await db
      .select()
      .from(categories)
      .where(eq(categories.userId, session.user.id));

    const catMap = new Map(allCategories.map((c) => [c.id, c]));

    const monthlyMap = new Map<string, number>();
    const categoryTotals = new Map<string, number>();

    for (const exp of allExpenses) {
      const d = new Date(exp.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthlyMap.set(key, (monthlyMap.get(key) ?? 0) + Number(exp.amount));
      if (exp.categoryId) {
        categoryTotals.set(
          exp.categoryId,
          (categoryTotals.get(exp.categoryId) ?? 0) + Number(exp.amount),
        );
      }
    }

    const monthlyData = Array.from(monthlyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, total]) => ({
        month,
        total: Math.round(total * 100) / 100,
      }));

    const totalExpenses = allExpenses.reduce(
      (sum, e) => sum + Number(e.amount),
      0,
    );

    const topCategories = Array.from(categoryTotals.entries())
      .map(([catId, total]) => {
        const cat = catMap.get(catId);
        return {
          name: cat?.name ?? "Unknown",
          color: cat?.color ?? "#6366f1",
          icon: cat?.icon ?? "shopping-cart",
          total: Math.round(total * 100) / 100,
          percentage: totalExpenses > 0 ? Math.round((total / totalExpenses) * 100) : 0,
        };
      })
      .sort((a, b) => b.total - a.total);

    const monthsCount = monthlyData.length || 1;
    const daysCount =
      allExpenses.length > 0
        ? Math.max(
            1,
            Math.ceil(
              (new Date(allExpenses[allExpenses.length - 1].date).getTime() -
                new Date(allExpenses[0].date).getTime()) /
                (1000 * 60 * 60 * 24),
            ),
          )
        : 1;

    return NextResponse.json({
      monthlyData,
      topCategories,
      dailyAverage: Math.round((totalExpenses / daysCount) * 100) / 100,
      totalExpenses: Math.round(totalExpenses * 100) / 100,
      averagePerMonth: Math.round((totalExpenses / monthsCount) * 100) / 100,
    });
  }

  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = 20;
  const offset = (page - 1) * limit;
  const search = searchParams.get("search") ?? "";
  const categoryFilter = searchParams.get("category") ?? "";
  const dateFrom = searchParams.get("from") ?? "";
  const dateTo = searchParams.get("to") ?? "";
  const sort = searchParams.get("sort") ?? "date_desc";
  const typeFilter = searchParams.get("type") ?? "expense";

  const conditions = [
    eq(expenses.userId, session.user.id),
    eq(expenses.type, typeFilter),
  ];

  if (search) {
    conditions.push(
      sql`LOWER(${expenses.description}) LIKE LOWER(${`%${search}%`})`,
    );
  }
  if (categoryFilter) {
    conditions.push(eq(expenses.categoryId, categoryFilter));
  }
  if (dateFrom) {
    conditions.push(sql`${expenses.date} >= ${new Date(dateFrom)}`);
  }
  if (dateTo) {
    conditions.push(sql`${expenses.date} <= ${new Date(dateTo)}`);
  }

  const orderBy =
    sort === "date_asc"
      ? asc(expenses.date)
      : sort === "amount_desc"
        ? desc(expenses.amount)
        : sort === "amount_asc"
          ? asc(expenses.amount)
          : desc(expenses.date);

  const items = await db
    .select()
    .from(expenses)
    .where(and(...conditions))
    .orderBy(orderBy)
    .limit(limit)
    .offset(offset);

  const allCategories = await db
    .select()
    .from(categories)
    .where(eq(categories.userId, session.user.id));

  const catMap = new Map(allCategories.map((c) => [c.id, c]));

  const itemsWithCategory = items.map((e) => ({
    ...e,
    amount: Number(e.amount),
    category: e.categoryId ? (catMap.get(e.categoryId) ?? null) : null,
  }));

  const totalResult = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(expenses)
    .where(and(...conditions))
    .then((r) => r[0]);

  return NextResponse.json({
    items: itemsWithCategory,
    total: Number(totalResult?.count ?? 0),
    page,
    totalPages: Math.ceil(Number(totalResult?.count ?? 0) / limit),
  });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userId = session.user.id;
    const body = await request.json();
    console.log("[POST /api/expenses] body:", JSON.stringify(body, null, 2));

    if (body.type === "category") {
      const cat = await db.transaction(async (tx) => {
        return tx
          .insert(categories)
          .values({
            name: body.name,
            userId,
            color: body.color ?? "#6366f1",
            icon: body.icon ?? "shopping-cart",
          })
          .returning();
      });
      await invalidateCache(session.user.id, "dashboard:*", "expenses");
      publishEvent(session.user.id, "category:created", { id: cat[0].id, name: cat[0].name });
      return NextResponse.json(cat[0], { status: 201 });
    }

    if (body.type === "salary") {
      await db.transaction(async (tx) => {
        const existing = await tx
          .select()
          .from(salaryConfig)
          .where(eq(salaryConfig.userId, userId))
          .then((r) => r[0]);

        if (existing) {
          await tx
            .update(salaryConfig)
            .set({
              amount: body.amount.toString(),
              currency: body.currency ?? "MAD",
              currentSavings: body.currentSavings?.toString(),
              updatedAt: new Date(),
            })
            .where(eq(salaryConfig.userId, userId));
        } else {
          await tx.insert(salaryConfig).values({
            userId,
            amount: body.amount.toString(),
            currency: body.currency ?? "MAD",
            currentSavings: body.currentSavings?.toString() ?? "0",
          });
        }
      });

      await invalidateCache(session.user.id, "dashboard:*");
      revalidatePath("/", "layout");
      publishEvent(session.user.id, "salary:updated", {});
      return NextResponse.json({ success: true });
    }

    const isIncome = body.type === "income";

    const exp = await db.transaction(async (tx) => {
      return tx
        .insert(expenses)
        .values({
          userId,
          amount: body.amount.toString(),
          description: body.description,
          categoryId: isIncome ? null : body.categoryId,
          type: body.type ?? "expense",
          date: new Date(body.date),
        })
        .returning();
    });

    await invalidateCache(session.user.id, "dashboard:*", "expenses");
    revalidatePath("/", "layout");
    publishEvent(session.user.id, `${isIncome ? "income" : "expense"}:created`, {
      id: exp[0].id,
    });
    return NextResponse.json(exp[0], { status: 201 });
  } catch (error) {
    console.error("[POST /api/expenses] Error:", error);
    if (error instanceof Error && "code" in error) {
      console.error("[POST /api/expenses] DB error code:", (error as any).code);
      console.error("[POST /api/expenses] DB error detail:", (error as any).detail);
      console.error("[POST /api/expenses] DB error hint:", (error as any).hint);
    }
    if (error instanceof Error) {
      console.error("[POST /api/expenses] Error message:", error.message);
      console.error("[POST /api/expenses] Error stack:", error.stack);
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userId = session.user.id;
    const body = await request.json();
    const { id, amount, description, categoryId, date } = body;

    const result = await db.transaction(async (tx) => {
      const exp = await tx
        .select()
        .from(expenses)
        .where(eq(expenses.id, id))
        .then((r) => r[0]);

      if (!exp || exp.userId !== userId) {
        return [];
      }

      return tx
        .update(expenses)
        .set({
          amount: amount.toString(),
          description,
          categoryId,
          date: new Date(date),
        })
        .where(eq(expenses.id, id))
        .returning();
    });

    if (result.length === 0) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const updated = result[0];

    await invalidateCache(session.user.id, "dashboard:*", "expenses");
    revalidatePath("/", "layout");
    publishEvent(session.user.id, "expense:updated", { id: updated.id });

    return NextResponse.json({ ...updated, amount: Number(updated.amount) });
  } catch (error) {
    console.error("Update error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userId = session.user.id;
    const { id } = await request.json();

    const deleted = await db.transaction(async (tx) => {
      const exp = await tx
        .select()
        .from(expenses)
        .where(eq(expenses.id, id))
        .then((r) => r[0]);

      if (!exp || exp.userId !== userId) {
        return false;
      }

      await tx.delete(expenses).where(eq(expenses.id, id));
      return true;
    });

    if (!deleted) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await invalidateCache(session.user.id, "dashboard:*", "expenses");
    revalidatePath("/", "layout");
    publishEvent(session.user.id, "expense:deleted", { id });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
