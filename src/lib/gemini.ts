import { GoogleGenAI } from "@google/genai";
import { RowSchema, geminiSchema, type Row } from "./schema";

export const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

// Keep old prompt versions so eval results can be compared. Don't edit one
// after running the eval on it, make a new one.
export const PROMPTS = {
  v0: (text: string) => `Extract every graded assessment from this course outline.\n\n<outline>\n${text}\n</outline>`,

};

export type PromptVersion = keyof typeof PROMPTS;
export const ACTIVE_PROMPT: PromptVersion = "v0";

// Returns the rows if the JSON is valid, or null if anything is wrong.
export function parseAnswer(answer: string): Row[] | null {
  try {
    const rows = JSON.parse(answer).assessments;
    const check = RowSchema.array().safeParse(rows);
    return check.success ? check.data : null;
  } catch {
    return null;
  }
}

// Asks Gemini, and asks once more if the answer doesn't pass Zod.
export async function askGemini(text: string, version: PromptVersion) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: PROMPTS[version](text),
        config: { responseMimeType: "application/json", responseJsonSchema: geminiSchema },
      });
      const rows = parseAnswer(response.text ?? "");
      if (rows) return { rows: rows, error: null, status: 200 };
    } catch (err) {
      console.error(err);
      if (String(err).includes("429") || String(err).includes("RESOURCE_EXHAUSTED")) {
        return { rows: null, error: "The free AI quota is used up. Try again in a minute, or try the sample.", status: 429 };
      }
      return { rows: null, error: "The AI service didn't respond. Try again, or try the sample.", status: 502 };
    }
  }
  return { rows: null, error: "The AI gave an answer we couldn't read. Try again.", status: 502 };
}