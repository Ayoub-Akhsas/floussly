import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(request: Request) {
  try {
    const { imageBase64 } = await request.json();

    if (!imageBase64) {
      return NextResponse.json(
        { error: "Image data is required" },
        { status: 400 },
      );
    }

    const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    const prompt =
      "You are a smart accountant. Analyze this receipt image. Extract the following details: 'title' (a short, concise name for the store or main item), 'amount' (the total numeric value as a float), and 'date' (the receipt date in YYYY-MM-DD format, or today's date if not found). Return ONLY a valid, minified JSON object with these exactly 3 keys. Do not include markdown formatting or any other text.";

    const result = await model.generateContent([
      { inlineData: { mimeType: "image/jpeg", data: base64Data } },
      { text: prompt },
    ]);

    const response = result.response.text();

    const cleaned = response.replace(/```json?/gi, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    if (!parsed.title || parsed.amount === undefined || !parsed.date) {
      return NextResponse.json(
        { error: "Could not extract required fields from receipt" },
        { status: 422 },
      );
    }

    return NextResponse.json({
      title: parsed.title,
      amount: parseFloat(parsed.amount),
      date: parsed.date,
    });
  } catch (error) {
    console.error("Receipt scan error:", error);
    return NextResponse.json(
      { error: "Failed to scan receipt" },
      { status: 500 },
    );
  }
}
