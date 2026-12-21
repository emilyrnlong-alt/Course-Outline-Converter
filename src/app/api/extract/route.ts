import { extractText, getDocumentProxy } from "unpdf";
import { ACTIVE_PROMPT, askGemini } from "@/lib/gemini";

// POST /api/extract with form fields: course, and either file (PDF) or text.
// Returns { course, assessments } or { error }. Nothing is saved.

export const maxDuration = 60; // Gemini can be slow

function error(status: number, message: string) {
  return Response.json({ error: message }, { status: status });
}

export async function POST(request: Request) {
  const form = await request.formData();
  const course = String(form.get("course") ?? "").trim();
  const file = form.get("file");
  let text = String(form.get("text") ?? "").trim();

  if (!course || course.length > 20) return error(400, "Enter a course code (20 characters or less).");

  if (file instanceof File && file.size > 0) {
    // Vercel's limit is 4.5 MB
    if (file.size > 4 * 1024 * 1024) return error(413, "That file is too big. The limit is 4 MB.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    // real PDFs start with "%PDF-", so don't just trust the file name
    if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") return error(415, "That file isn't a PDF.");
    try {
      const pdf = await extractText(await getDocumentProxy(bytes), { mergePages: true });
      text = pdf.text.trim();
    } catch {
      return error(422, "We couldn't read that PDF. Paste the text instead.");
    }
  }

  if (text.length < 100) return error(400, "Not enough text to be an outline. If it's a scanned PDF, paste the text.");
  if (text.length > 60000) return error(413, "That's really long. Paste just the grading and schedule part.");
  if (!process.env.GEMINI_API_KEY) return error(503, "The server has no Gemini API key. Try the sample outline.");

  const result = await askGemini(text, ACTIVE_PROMPT);
  if (!result.rows) return error(result.status, result.error!);

  return Response.json({ course: course, assessments: result.rows.map((row) => ({ ...row, course: course })) });
}