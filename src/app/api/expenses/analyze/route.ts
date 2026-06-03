import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { expenses, categories } from "@/lib/db/schema";
import { eq, and, gte, lte } from "drizzle-orm";
import { GoogleGenerativeAI } from "@google/generative-ai";

function getCycleDates() {
  const now = new Date();
  const today = now.getUTCDate();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();

  let startYear: number, startMonth: number;
  let endYear: number, endMonth: number;

  if (today >= 25) {
    startYear = y;
    startMonth = m;
    endYear = m === 11 ? y + 1 : y;
    endMonth = m === 11 ? 0 : m + 1;
  } else {
    startYear = m === 0 ? y - 1 : y;
    startMonth = m === 0 ? 11 : m - 1;
    endYear = y;
    endMonth = m;
  }

  const pad = (n: number) => String(n).padStart(2, "0");

  const cycleStart = new Date(
    `${startYear}-${pad(startMonth + 1)}-25T00:00:00.000Z`,
  );
  const cycleEnd = new Date(
    `${endYear}-${pad(endMonth + 1)}-24T23:59:59.999Z`,
  );

  return { cycleStart, cycleEnd };
}

const DEFAULT_RESPONSE = {
  biggestCategory: "None",
  optimizationTip: "No expenses to analyze yet.",
  savingTips: ["Add some expenses to get personalized saving tips."],
  alternativeSuggestion: "No recurring expenses found.",
};

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { locale } = await request.json();
    const { cycleStart, cycleEnd } = getCycleDates();

    const rows = await db
      .select({
        id: expenses.id,
        amount: expenses.amount,
        description: expenses.description,
        date: expenses.date,
        categoryName: categories.name,
      })
      .from(expenses)
      .leftJoin(categories, eq(expenses.categoryId, categories.id))
      .where(
        and(
          eq(expenses.userId, session.user.id),
          eq(expenses.type, "expense"),
          gte(expenses.date, cycleStart),
          lte(expenses.date, cycleEnd),
        ),
      );

    if (!rows || rows.length === 0) {
      return NextResponse.json(DEFAULT_RESPONSE);
    }

    const now = new Date();
    const daysRemaining = Math.ceil(
      (cycleEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );

    const formatted = rows.map((r) => ({
      title: r.description,
      amount: Number(r.amount),
      category: r.categoryName ?? "Uncategorized",
      date: r.date.toISOString(),
    }));

    const fmtCycleStart = cycleStart.toISOString().slice(0, 10);
    const fmtCycleEnd = cycleEnd.toISOString().slice(0, 10);
    const fmtToday = now.toISOString().slice(0, 10);

    const languageInstruction =
      locale === "ar"
        ? "IMPORTANT: You MUST respond entirely in Arabic. Use professional Arabic suitable for a finance app."
        : locale === "fr"
          ? "IMPORTANT: You MUST respond entirely in French. Use professional French suitable for a finance app."
          : "IMPORTANT: You MUST respond entirely in English. Use professional English suitable for a finance app.";

    const systemPrompt = `${languageInstruction}
You are a financial advisor analyzing expenses for a custom billing cycle that strictly runs from the 25th to the 24th of every month. The current cycle started on ${fmtCycleStart} and ends on ${fmtCycleEnd}. Today is ${fmtToday}. There are exactly ${daysRemaining} days left in this cycle. Base all your pacing advice, savings tips, and budget warnings on how many days are left until this specific cycle resets, NOT on a standard calendar month.

Analyze the provided list of expenses for a Moroccan user.
1. Identify the 'biggest spending category' and suggest how to optimize it.
2. Provide 2 concrete tips on how to save money for the remainder of this cycle in Moroccan Dirhams (MAD).
3. Suggest a cheaper local alternative for one of the recurring expenses found in the list.
Return ONLY a raw, valid JSON object. Do not wrap it in markdown blockquotes or add any conversational text before or after. The JSON must have these exact keys: { biggestCategory, optimizationTip, savingTips, alternativeSuggestion }. Ensure savingTips is an array of strings.`;

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    const result = await model.generateContent([
      { text: systemPrompt },
      { text: JSON.stringify(formatted) },
    ]);

    const rawText = result.response.text();
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    const cleanJsonString = jsonMatch
      ? jsonMatch[0]
          .replace(/,\s*}/g, "}")
          .replace(/,\s*]/g, "]")
      : rawText;
    const parsed = JSON.parse(cleanJsonString);

    if (parsed.savingTips && typeof parsed.savingTips === "string") {
      parsed.savingTips = [parsed.savingTips];
    }

    return NextResponse.json(parsed);
  } catch (error) {
    console.error("Expense analysis error:", error);
    const status = (error as any)?.status;
    if (status === 429) {
      return NextResponse.json(
        {
          error: "quota_exceeded",
          message:
            "AI analysis is currently busy. Please try again in a minute.",
        },
        { status: 429 },
      );
    }
    return NextResponse.json(
      { error: "Failed to analyze expenses" },
      { status: 500 },
    );
  }
}
