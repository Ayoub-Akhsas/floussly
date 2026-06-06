import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { subscriptions, expenses } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { invalidateCache } from "@/lib/redis";
import { publishEvent } from "@/lib/event-bus";
import { revalidatePath } from "next/cache";
import { addMonths, addWeeks, addYears } from "date-fns";

function computeNextDate(current: Date, cycle: string): Date {
  switch (cycle) {
    case "weekly":
      return addWeeks(current, 1);
    case "monthly":
      return addMonths(current, 1);
    case "quarterly":
      return addMonths(current, 3);
    case "yearly":
      return addYears(current, 1);
    default:
      return addMonths(current, 1);
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await request.json();

    const sub = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.id, id))
      .then((r) => r[0]);

    if (!sub || sub.userId !== session.user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const now = new Date();
    await db.insert(expenses).values({
      userId: session.user.id,
      amount: sub.amount,
      description: `${sub.name} (Subscription)`,
      categoryId: sub.categoryId,
      date: now,
    });

    const nextDate = computeNextDate(
      new Date(sub.nextBillingDate),
      sub.billingCycle,
    );

    await db
      .update(subscriptions)
      .set({ nextBillingDate: nextDate })
      .where(eq(subscriptions.id, id));

    await invalidateCache(session.user.id, "dashboard", "expenses", "subscriptions");
    revalidatePath("/");
    revalidatePath("/expenses");
    revalidatePath("/subscriptions");
    publishEvent(session.user.id, "subscription:paid", { id: sub.id });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Subscription pay error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
