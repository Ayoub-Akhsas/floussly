import { auth } from "@/lib/auth";
import { AnalyticsClient } from "./analytics-client";

export default async function AnalyticsPage() {
  const session = await auth();
  if (!session?.user?.id) return null;

  return <AnalyticsClient />;
}
