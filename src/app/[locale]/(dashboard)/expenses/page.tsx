import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { categories } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { ExpensesClient } from "./expenses-client";

export default async function ExpensesPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const allCategories = await db
    .select()
    .from(categories)
    .where(eq(categories.userId, session.user.id));

  return <ExpensesClient categories={allCategories} />;
}
