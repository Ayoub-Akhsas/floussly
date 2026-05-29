import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { categories } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { SubscriptionsClient } from "./subscriptions-client";

export default async function SubscriptionsPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const allCategories = await db
    .select()
    .from(categories)
    .where(eq(categories.userId, session.user.id));

  return <SubscriptionsClient categories={allCategories} />;
}
