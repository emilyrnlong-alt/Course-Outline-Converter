"use client";

import { Bar, BarChart, Cell, LabelList, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { makeCalendar } from "@/lib/calendar";
import { addDays, formatDate, getDueDate, type Term } from "@/lib/dates";
import { getWeeks, HEAVY_WEEK } from "@/lib/rules";
import type { Assessment } from "@/lib/schema";

type Props = { items: Assessment[]; term: Term };

export default function Dashboard({ items, term }: Props) {
  const weeks = getWeeks(items, term);
  const heavy = weeks.filter((w) => w.total > HEAVY_WEEK);
  const unscheduled = items.filter((item) => !getDueDate(item, term));

  let busiest = weeks[0];
  for (const week of weeks) if (week.total > busiest.total) busiest = week;

  // the chart label says "heavy" too, so it's not just the red color
  const chartData = weeks.map((w) => ({
    name: w.label.replace("Week ", "W"),
    total: w.total,
    label: w.total > HEAVY_WEEK ? `${w.total}% heavy` : w.total > 0 ? `${w.total}%` : "",
  }));

  function download() {
    const calendar = makeCalendar(items, term);
    if (!calendar.text) return alert("Nothing has a date yet.");
    // make a file in the browser and click a hidden link to download it
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([calendar.text], { type: "text/calendar" }));
    link.download = "deadlines.ics";
    link.click();
  }

  return (
    <section>
      <h2>4. Your workload</h2>
      {busiest && busiest.total > 0 && (
        <p className="big">
          Busiest week: <strong>{busiest.label}</strong> ({formatDate(busiest.start)} to{" "}
          {formatDate(addDays(busiest.start, 6))}), with <strong>{busiest.total}%</strong> due.
        </p>
      )}

      <div className="chart">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData} margin={{ top: 40 }}>
            <XAxis dataKey="name" interval={0} />
            <YAxis unit="%" />
            <ReferenceLine y={HEAVY_WEEK} stroke="black" strokeDasharray="6 4" />
            <Bar dataKey="total" isAnimationActive={false}>
              {chartData.map((d, i) => (
                <Cell key={i} fill={d.total > HEAVY_WEEK ? "#b3261e" : "#0b57d0"} />
              ))}
              <LabelList dataKey="label" position="top" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="help">Weight due each week. The dashed line is {HEAVY_WEEK}%. Weeks over it are heavy.</p>

      <h3>Heavy weeks</h3>
      {heavy.length === 0 && <p>None.</p>}
      <ul>
        {heavy.map((week) => (
          <li key={week.label}>
            {week.label} ({week.total}%): {week.items.map((item) => `${item.course} ${item.title}`).join(", ")}
          </li>
        ))}
      </ul>

      <h3>Unscheduled</h3>
      {unscheduled.length === 0 && <p>Everything has a date.</p>}
      <ul>
        {unscheduled.map((item, i) => (
          <li key={i}>
            {item.course} {item.title} (outline says: &quot;{item.dateText || "nothing"}&quot;)
          </li>
        ))}
      </ul>

      <h2>5. Add to your calendar</h2>
      <p className="help">Every dated deadline becomes an all-day event. Works with Google, Apple and Outlook calendars.</p>
      <button onClick={download}>Download calendar file (.ics)</button>
    </section>
  );
}