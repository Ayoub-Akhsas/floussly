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

      const passwordHash = await bcrypt.hash(newPassword, 12);
      const userId = session.user.id;

      await db.transaction(async (tx) => {
        const user = await tx
          .select()
          .from(users)
          .where(eq(users.id, userId))
          .then((r) => r[0]);

        if (!user) {
          throw new Error("User not found");
        }

        if (user.passwordHash) {
          if (!currentPassword) {
            throw new Error("Current password is required");
          }
          const valid = await bcrypt.compare(currentPassword, user.passwordHash);
          if (!valid) {
            throw new Error("Current password is incorrect");
          }
        }

        await tx
          .update(users)
          .set({ passwordHash })
          .where(eq(users.id, userId));
      });

      revalidatePath("/", "layout");
      publishEvent(session.user.id, "user:updated", {});
      return NextResponse.json({ success: true });
    }

    const userId = session.user.id;
    const { name, email } = body;

    await db.transaction(async (tx) => {
      if (email) {
        const existing = await tx
          .select()
          .from(users)
          .where(eq(users.email, email))
          .then((r) => r[0]);

        if (existing && existing.id !== userId) {
          throw new Error("Email already in use");
        }
      }

      await tx
        .update(users)
        .set({
          ...(name !== undefined && { name }),
          ...(email !== undefined && { email }),
        })
        .where(eq(users.id, userId));
    });

    revalidatePath("/", "layout");
    publishEvent(session.user.id, "user:updated", {});
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("User update error:", error);
    if (error instanceof Error) {
      const status =
        error.message === "Email already in use"
          ? 409
          : error.message === "Current password is required" ||
              error.message === "Current password is incorrect" ||
              error.message === "New password is required"
            ? 400
            : 404;
      return NextResponse.json({ error: error.message }, { status });
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
