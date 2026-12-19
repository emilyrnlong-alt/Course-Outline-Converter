import { z } from "zod";
import { isValidDate } from "./dates";

// Rules for every row (the prompt, my labels and the app all use these):
// - Not in the outline = null. Never guess.
// - "TBD" = dueDate null, dueWeek null, dateText "TBD".
// - "Week 5" with no date = dueWeek 5, dueDate null.
// - Date range like "March 15-19" = the last day.
// - "Best 4 of 5 quizzes, 20%" = 5 quiz rows, each weightPercent 5 (20 / 4)
//   and countBest 4. The total only counts the best 4.

export const TYPES = ["assignment", "quiz", "midterm", "final", "project", "lab", "participation", "other"] as const;

export const RowSchema = z.object({
  title: z.string().min(1),
  type: z.enum(TYPES),
  dueDate: z.string().refine(isValidDate).nullable(),
  dueWeek: z.number().int().min(1).max(20).nullable(),
  dateText: z.string(),
  weightPercent: z.number().min(0).max(100).nullable(),
  countBest: z.number().int().min(1).nullable(),
  notes: z.string(),
});

export type Row = z.infer<typeof RowSchema>;

// A row in the app also has the course code (the user types it, not the AI)
export type Assessment = Row & { course: string };

// The shape Gemini has to answer in. Gemini only supports simple JSON schemas,
// so nullable fields are written as ["string", "null"].
export const geminiSchema = {
  type: "object",
  properties: {
    assessments: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          type: { type: "string", enum: [...TYPES] },
          dueDate: { type: ["string", "null"], format: "date" },
          dueWeek: { type: ["integer", "null"] },
          dateText: { type: "string" },
          weightPercent: { type: ["number", "null"] },
          countBest: { type: ["integer", "null"] },
          notes: { type: "string" },
        },
        required: ["title", "type", "dueDate", "dueWeek", "dateText", "weightPercent", "countBest", "notes"],
      },
    },
  },
  required: ["assessments"],
};