import type { Assessment } from "./schema";

// Dates are "YYYY-MM-DD" strings. I do the math in UTC so timezones can't
// move a deadline by a day. These strings also sort right, so < and > work.

export type Term = {
  startDate: string;
  readingWeekStart: string | null;
};

export function isValidDate(text: string): boolean {
  const d = new Date(text + "T00:00:00Z");
  // new Date turns "2027-02-30" into March 2, so check it comes back the same
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}

export function addDays(date: string, days: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  const ms = new Date(to + "T00:00:00Z").getTime() - new Date(from + "T00:00:00Z").getTime();
  return Math.round(ms / 86400000);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2027-02-08" -> "Feb 8"
export function formatDate(date: string): string {
  return MONTHS[Number(date.slice(5, 7)) - 1] + " " + Number(date.slice(8, 10));
}

// Week 1 starts on the first day of classes. Reading week doesn't get a number.
// "Week 5" means the first day of week 5 (early is safer than late).
export function weekToDate(week: number, term: Term): string {
  let date = addDays(term.startDate, (week - 1) * 7);
  if (term.readingWeekStart && date >= term.readingWeekStart) date = addDays(date, 7);
  return date;
}

// "Week 5", "Reading week" or "Before term"
export function weekLabel(date: string, term: Term): string {
  if (date < term.startDate) return "Before term";
  let days = daysBetween(term.startDate, date);
  if (term.readingWeekStart && date >= term.readingWeekStart) {
    if (date < addDays(term.readingWeekStart, 7)) return "Reading week";
    days -= 7;
  }
  return "Week " + (Math.floor(days / 7) + 1);
}

// The date the app uses: the real date, or the start of the week, or null.
export function getDueDate(item: Assessment, term: Term): string | null {
  if (item.dueDate) return item.dueDate;
  if (item.dueWeek) return weekToDate(item.dueWeek, term);
  return null;
}

export function checkTerm(term: Term): string | null {
  if (!term.startDate) return "Enter the date your term starts.";
  if (term.readingWeekStart) {
    if (term.readingWeekStart <= term.startDate) return "Reading week has to be after the term starts.";
    if (daysBetween(term.startDate, term.readingWeekStart) % 7 !== 0) {
      return "Reading week should start on the same weekday as the term (usually a Monday).";
    }
  }
  return null;
}