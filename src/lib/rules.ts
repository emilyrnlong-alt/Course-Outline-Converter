import { addDays, getDueDate, weekLabel, weekToDate, type Term } from "./dates";
import type { Assessment } from "./schema";

// My own checks, not the AI's. Every flag has text so it doesn't rely on color.

export type Flag = { level: "warning" | "info"; text: string };

export const HEAVY_WEEK = 20; // weeks with more than 20% due are heavy

export function getRowFlags(item: Assessment): Flag[] {
  const flags: Flag[] = [];
  if (!item.dueDate && !item.dueWeek) {
    if (/\b(tbd|tba)\b/i.test(item.dateText)) {
      flags.push({ level: "warning", text: "Date is TBD in the outline. Add it when it's announced." });
    } else {
      flags.push({ level: "warning", text: "No due date found. Check the outline and add one." });
    }
  }
  if (!item.dueDate && item.dueWeek) {
    flags.push({ level: "info", text: `Outline only says Week ${item.dueWeek}. Date shown is the start of that week.` });
  }
  if (item.weightPercent === null) {
    flags.push({ level: "warning", text: "No weight found. Check the outline and add the percent." });
  }
  return flags;
}

// Adds up one course. For "best 4 of 5" types, only the 4 biggest count.
export function getCourseTotal(courseItems: Assessment[]): number {
  let total = 0;
  const typesDone: string[] = [];

  for (const item of courseItems) {
    if (item.countBest === null) {
      total += item.weightPercent ?? 0;
    } else if (!typesDone.includes(item.type)) {
      typesDone.push(item.type);
      const weights = courseItems
        .filter((i) => i.type === item.type && i.countBest !== null)
        .map((i) => i.weightPercent ?? 0)
        .sort((a, b) => b - a);
      for (const w of weights.slice(0, item.countBest)) total += w;
    }
  }
  return Math.round(total * 100) / 100; // so 33.33 * 3 doesn't show as 99.98999
}

export function getCourseFlags(courseItems: Assessment[]): Flag[] {
  const total = getCourseTotal(courseItems);
  if (Math.abs(total - 100) <= 1) return [];
  return [{ level: "warning", text: `Weights add up to ${total}%, not 100%.` }];
}

export function getCourses(items: Assessment[]): string[] {
  const courses: string[] = [];
  for (const item of items) if (!courses.includes(item.course)) courses.push(item.course);
  return courses;
}

export type Week = { label: string; start: string; total: number; items: Assessment[] };

// One bar per week, from week 1 to the last week with something due.
export function getWeeks(items: Assessment[], term: Term): Week[] {
  const weeks: Week[] = [];
  const dated = items.filter((item) => getDueDate(item, term));

  let lastWeek = 1;
  for (const item of dated) {
    const label = weekLabel(getDueDate(item, term)!, term);
    if (label.startsWith("Week ")) lastWeek = Math.max(lastWeek, Number(label.slice(5)));
  }

  if (dated.some((item) => getDueDate(item, term)! < term.startDate)) {
    weeks.push({ label: "Before term", start: addDays(term.startDate, -7), total: 0, items: [] });
  }
  for (let w = 1; w <= lastWeek; w++) {
    const start = weekToDate(w, term);
    if (term.readingWeekStart && start > term.readingWeekStart && !weeks.some((x) => x.label === "Reading week")) {
      weeks.push({ label: "Reading week", start: term.readingWeekStart, total: 0, items: [] });
    }
    weeks.push({ label: "Week " + w, start: start, total: 0, items: [] });
  }

  for (const item of dated) {
    const week = weeks.find((w) => w.label === weekLabel(getDueDate(item, term)!, term));
    if (week) {
      week.items.push(item);
      week.total = Math.round((week.total + (item.weightPercent ?? 0)) * 100) / 100;
    }
  }
  return weeks;
}