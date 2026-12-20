"use client";

import { useEffect, useState } from "react";
import AddOutline from "@/components/AddOutline";
import Dashboard from "@/components/Dashboard";
import ReviewTable from "@/components/ReviewTable";
import TermSetup from "@/components/TermSetup";
import type { Term } from "@/lib/dates";
import sample from "@/lib/sample.json";
import type { Assessment } from "@/lib/schema";

export default function Home() {
  const [term, setTerm] = useState<Term | null>(null);
  const [items, setItems] = useState<Assessment[]>([]);
  const [loaded, setLoaded] = useState(false);

  // load saved data from the browser when the page opens
  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem("deadlines") ?? "{}");
    if (saved.term) setTerm(saved.term);
    if (saved.items) setItems(saved.items);
    setLoaded(true);
  }, []);

  // save every time something changes
  useEffect(() => {
    if (loaded) localStorage.setItem("deadlines", JSON.stringify({ term: term, items: items }));
  }, [term, items, loaded]);

  function addCourse(course: string, newItems: Assessment[]) {
    if (items.some((item) => item.course === course) && !confirm(`Replace ${course}?`)) return;
    setItems([...items.filter((item) => item.course !== course), ...newItems]);
  }

  // sample mode: already extracted, so it doesn't use the API
  function loadSample() {
    if (!term) setTerm(sample.term);
    addCourse(sample.course, sample.assessments.map((row) => ({ ...row, course: sample.course }) as Assessment));
  }

  if (!loaded) return null;

  return (
    <main>
      <h1>Outline to Deadlines</h1>
      <p className="help">Turn your course outlines into a deadline list, a workload chart and a calendar file.</p>

      <TermSetup key={term?.startDate} term={term} onSave={setTerm} />
      <AddOutline disabled={!term} onAdd={addCourse} onSample={loadSample} />

      {term && items.length > 0 && (
        <>
          <ReviewTable items={items} onChange={setItems} term={term} />
          <Dashboard items={items} term={term} />
          <button className="link" onClick={() => confirm("Delete everything?") && setItems([])}>
            Clear all my data
          </button>
        </>
      )}
    </main>
  );
}