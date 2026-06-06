import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { categories, expenses } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { invalidateCache } from "@/lib/redis";
import { publishEvent } from "@/lib/event-bus";
import { revalidatePath } from "next/cache";

export async function DELETE(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await request.json();

    const cat = await db
      .select()
      .from(categories)
      .where(eq(categories.id, id))
      .then((r) => r[0]);

    if (!cat || cat.userId !== session.user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await db.delete(categories).where(eq(categories.id, id));
    await invalidateCache(session.user.id, "dashboard:*");
    revalidatePath("/", "layout");
    publishEvent(session.user.id, "category:deleted", { id });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete category error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
