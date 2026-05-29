import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { categories, salaryConfig, users, accounts } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { SettingsClient } from "./settings-client";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const userCategories = await db
    .select()
    .from(categories)
    .where(eq(categories.userId, session.user.id));

  const salary = await db
    .select()
    .from(salaryConfig)
    .where(eq(salaryConfig.userId, session.user.id))
    .then((r) => r[0] ?? null);

  const user = await db
    .select()
    .from(users)
    .where(eq(users.id, session.user.id))
    .then((r) => r[0]);

  const hasPassword = !!user?.passwordHash;

  const googleAccount = await db
    .select()
    .from(accounts)
    .where(
      and(eq(accounts.userId, session.user.id), eq(accounts.provider, "google")),
    )
    .then((r) => r[0] ?? null);

  const hasGoogleLinked = !!googleAccount;

  return (
    <SettingsClient
      user={{ name: session.user.name ?? "", email: session.user.email ?? "" }}
      categories={userCategories}
      salary={salary ? { amount: Number(salary.amount), currency: salary.currency, currentSavings: Number(salary.currentSavings) } : null}
      hasPassword={hasPassword}
      hasGoogleLinked={hasGoogleLinked}
    />
  );
}
