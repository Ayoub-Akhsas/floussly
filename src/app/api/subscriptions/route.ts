import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { subscriptions, categories } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { invalidateCache } from "@/lib/redis";
import { publishEvent } from "@/lib/event-bus";
import { revalidatePath } from "next/cache";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const items = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, session.user.id))
    .orderBy(subscriptions.nextBillingDate);

  const allCategories = await db
    .select()
    .from(categories)
    .where(eq(categories.userId, session.user.id));

  const catMap = new Map(allCategories.map((c) => [c.id, c]));

  const itemsWithCategory = items.map((s) => ({
    ...s,
    amount: Number(s.amount),
    category: catMap.get(s.categoryId) ?? null,
  }));

  return NextResponse.json(itemsWithCategory);
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userId = session.user.id;
    const body = await request.json();
    const sub = await db.transaction(async (tx) => {
      return tx
        .insert(subscriptions)
        .values({
          userId,
          name: body.name,
          amount: body.amount.toString(),
          billingCycle: body.billingCycle,
          categoryId: body.categoryId,
          nextBillingDate: new Date(body.nextBillingDate),
        })
        .returning();
    });

    await invalidateCache(session.user.id, "subscriptions");
    revalidatePath("/", "layout");
    publishEvent(session.user.id, "subscription:created", { id: sub[0].id });
    return NextResponse.json(sub[0], { status: 201 });
  } catch (error) {
    console.error("Subscription API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
