import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { invalidateCache } from "@/lib/redis";
import { publishEvent } from "@/lib/event-bus";
import { revalidatePath } from "next/cache";

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (body.type === "password") {
      const { currentPassword, newPassword } = body;

      if (!newPassword) {
        return NextResponse.json(
          { error: "New password is required" },
          { status: 400 },
        );
      }

      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters" },
          { status: 400 },
        );
      }

      const user = await db
        .select()
        .from(users)
        .where(eq(users.id, session.user.id))
        .then((r) => r[0]);

      if (!user) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      if (user.passwordHash) {
        if (!currentPassword) {
          return NextResponse.json(
            { error: "Current password is required" },
            { status: 400 },
          );
        }
        const valid = await bcrypt.compare(currentPassword, user.passwordHash);
        if (!valid) {
          return NextResponse.json(
            { error: "Current password is incorrect" },
            { status: 400 },
          );
        }
      }

      const passwordHash = await bcrypt.hash(newPassword, 12);

      await db
        .update(users)
        .set({ passwordHash })
        .where(eq(users.id, session.user.id));

      revalidatePath("/", "layout");
      publishEvent(session.user.id, "user:updated", {});
      return NextResponse.json({ success: true });
    }

    const { name, email } = body;

    if (email) {
      const existing = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .then((r) => r[0]);

      if (existing && existing.id !== session.user.id) {
        return NextResponse.json(
          { error: "Email already in use" },
          { status: 409 },
        );
      }
    }

    await db
      .update(users)
      .set({
        ...(name !== undefined && { name }),
        ...(email !== undefined && { email }),
      })
      .where(eq(users.id, session.user.id));

    revalidatePath("/", "layout");
    publishEvent(session.user.id, "user:updated", {});
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("User update error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
