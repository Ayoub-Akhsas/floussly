import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(request: Request) {
  try {
    const { expenses, locale } = await request.json();

    if (!expenses || !Array.isArray(expenses) || expenses.length === 0) {
      return NextResponse.json(
        { error: "Expenses array is required and must not be empty" },
        { status: 400 },
      );
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    const languageInstruction =
      locale === "ar"
        ? "IMPORTANT: You MUST respond entirely in Arabic. Use professional Arabic suitable for a finance app."
        : locale === "fr"
          ? "IMPORTANT: You MUST respond entirely in French. Use professional French suitable for a finance app."
          : "IMPORTANT: You MUST respond entirely in English. Use professional English suitable for a finance app.";

    const systemPrompt = `${languageInstruction}
You are a top-tier financial coach for a Moroccan user. Analyze the provided list of expenses.
1. Identify the 'biggest spending category' and suggest how to optimize it.
2. Provide 2 concrete tips on how to save money next month in Moroccan Dirhams (MAD).
3. Suggest a cheaper local alternative for one of the recurring expenses found in the list.
Return the response in a structured JSON format with these keys: { biggestCategory, optimizationTip, savingTips, alternativeSuggestion }.`;

    const result = await model.generateContent([
      { text: systemPrompt },
      { text: JSON.stringify(expenses) },
    ]);

    const response = result.response.text();
    const cleaned = response.replace(/```json?/gi, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    return NextResponse.json(parsed);
  } catch (error) {
    console.error("Expense analysis error:", error);
    return NextResponse.json(
      { error: "Failed to analyze expenses" },
      { status: 500 },
    );
  }
}
