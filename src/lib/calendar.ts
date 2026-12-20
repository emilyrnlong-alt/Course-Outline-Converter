import { createEvents, type EventAttributes } from "ics";
import { addDays, getDueDate, type Term } from "./dates";
import type { Assessment } from "./schema";

function toArray(date: string): [number, number, number] {
  return [Number(date.slice(0, 4)), Number(date.slice(5, 7)), Number(date.slice(8, 10))];
}

// One all-day event per deadline. Items with no date are skipped.
// The end date has to be the NEXT day for all-day events, or some calendars drop them.
export function makeCalendar(items: Assessment[], term: Term) {
  const events: EventAttributes[] = [];

  items.forEach((item, i) => {
    const date = getDueDate(item, term);
    if (!date) return;

    let title = item.course + ": " + item.title;
    if (item.weightPercent !== null) title += ` (${item.weightPercent}%)`;
    let description = `Outline says: "${item.dateText}"`;
    if (!item.dueDate) description = `Estimated, the outline only says Week ${item.dueWeek}. ` + description;

    events.push({
      uid: `${i}-${item.course}-${item.title}`.replace(/[^a-zA-Z0-9-]/g, "") + "@deadlines",
      title: title,
      description: description,
      start: toArray(date),
      end: toArray(addDays(date, 1)),
    });
  });

  const result = createEvents(events, { calName: "Course deadlines" });
  return { text: result.value ?? null, count: events.length, skipped: items.length - events.length };
}