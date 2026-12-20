"use client";

import { useState } from "react";
import { checkTerm, formatDate, type Term } from "@/lib/dates";

type Props = { term: Term | null; onSave: (term: Term) => void };

export default function TermSetup({ term, onSave }: Props) {
  const [editing, setEditing] = useState(!term);
  const [start, setStart] = useState(term?.startDate ?? "");
  const [readingWeek, setReadingWeek] = useState(term?.readingWeekStart ?? "");
  const [error, setError] = useState<string | null>(null);

  function save(e: React.FormEvent) {
    e.preventDefault();
    const newTerm = { startDate: start, readingWeekStart: readingWeek || null };
    const problem = checkTerm(newTerm);
    setError(problem);
    if (problem) return;
    onSave(newTerm);
    setEditing(false);
  }

  if (term && !editing) {
    return (
      <section>
        <h2>1. Your term</h2>
        <p>
          Starts {formatDate(term.startDate)}
          {term.readingWeekStart ? `, reading week ${formatDate(term.readingWeekStart)}` : ""}.{" "}
          <button className="link" onClick={() => setEditing(true)}>
            Change
          </button>
        </p>
      </section>
    );
  }

  return (
    <section>
      <h2>1. Your term</h2>
      <form onSubmit={save}>
        <label htmlFor="start">First day of classes</label>
        <input id="start" type="date" required value={start} onChange={(e) => setStart(e.target.value)} />

        <label htmlFor="reading">Reading week starts (optional)</label>
        <input id="reading" type="date" value={readingWeek} onChange={(e) => setReadingWeek(e.target.value)} />

        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit">Save term</button>
      </form>
    </section>
  );
}