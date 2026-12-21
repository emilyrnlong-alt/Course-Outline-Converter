import { expect, test } from "vitest";
import { makeCalendar } from "./calendar";
import { addDays, getDueDate, isValidDate, weekLabel, weekToDate } from "./dates";
import { parseAnswer } from "./gemini";
import { getCourseTotal, getRowFlags, getWeeks } from "./rules";
import sample from "./sample.json";
import type { Assessment } from "./schema";

// run with: npm test

const term = { startDate: "2027-01-11", readingWeekStart: "2027-02-15" };
const items = sample.assessments.map((row) => ({ ...row, course: "PSYC 1010" }) as Assessment);

test("dates don't move with timezones or bad input", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(addDays("2027-03-14", 1)).toBe("2027-03-15"); // daylight saving day
  expect(isValidDate("2027-02-30")).toBe(false);
});

test("weeks skip reading week", () => {
  expect(weekToDate(5, term)).toBe("2027-02-08");
  expect(weekToDate(6, term)).toBe("2027-02-22");
  expect(weekLabel("2027-02-17", term)).toBe("Reading week");
  expect(weekLabel("2027-02-22", term)).toBe("Week 6");
});

test("flags", () => {
  const final = items.find((i) => i.title === "Final exam")!;
  const midterm = items.find((i) => i.title === "Midterm exam")!;
  expect(getRowFlags(final)[0].text).toContain("TBD");
  expect(getRowFlags(midterm)[0].level).toBe("info");
  expect(getDueDate(final, term)).toBe(null);
});

test("best 4 of 5 only counts 4 quizzes", () => {
  expect(getCourseTotal(items)).toBe(100);
});

test("busiest week in the sample is week 5", () => {
  const week5 = getWeeks(items, term).find((w) => w.label === "Week 5")!;
  expect(week5.total).toBe(40);
});

test("calendar events end the next day", () => {
  const calendar = makeCalendar(items, term);
  expect(calendar.count).toBe(8);
  expect(calendar.text).toContain("DTSTART;VALUE=DATE:20270210");
  expect(calendar.text).toContain("DTEND;VALUE=DATE:20270211");
});

test("bad AI answers are rejected", () => {
  expect(parseAnswer(JSON.stringify({ assessments: sample.assessments }))?.length).toBe(10);
  expect(parseAnswer("not json")).toBe(null);
  expect(parseAnswer(JSON.stringify({ assessments: [{ title: "Quiz" }] }))).toBe(null);
});