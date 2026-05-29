import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { subscriptions } from "@/lib/db/schema";
import { eq, and, lte } from "drizzle-orm";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const items = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.userId, session.user.id),
        lte(subscriptions.nextBillingDate, tomorrow),
      ),
    )
    .orderBy(subscriptions.nextBillingDate);

  const result = items.map((s) => ({
    id: s.id,
    name: s.name,
    amount: Number(s.amount),
    billingCycle: s.billingCycle,
    nextBillingDate: s.nextBillingDate,
  }));

  return NextResponse.json(result);
}
