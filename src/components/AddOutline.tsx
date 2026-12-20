"use client";

import { useState } from "react";
import type { Assessment } from "@/lib/schema";

type Props = {
  disabled: boolean;
  onAdd: (course: string, items: Assessment[]) => void;
  onSample: () => void;
};

export default function AddOutline({ disabled, onAdd, onSample }: Props) {
  const [course, setCourse] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const form = new FormData();
    form.append("course", course);
    form.append("text", text);
    if (file) form.append("file", file);

    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/extract", { method: "POST", body: form });
      const data = await response.json();
      if (response.ok) {
        onAdd(data.course, data.assessments);
        setCourse("");
        setText("");
      } else {
        setError(data.error);
      }
    } catch {
      setError("Couldn't reach the server. Check your connection.");
    }
    setLoading(false);
  }

  return (
    <section>
      <h2>2. Add a course outline</h2>
      {disabled && <p className="help">Set up your term first (or try the sample).</p>}

      <form onSubmit={submit}>
        <fieldset disabled={disabled || loading}>
          <label htmlFor="course">Course code</label>
          <input id="course" required maxLength={20} placeholder="PSYC 1010" value={course} onChange={(e) => setCourse(e.target.value)} />

          <label htmlFor="file">Upload a PDF (up to 4 MB)</label>
          <input id="file" type="file" accept=".pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />

          <label htmlFor="text">Or paste the outline text</label>
          <textarea id="text" rows={6} value={text} onChange={(e) => setText(e.target.value)} />

          <p className="privacy">
            <strong>Privacy:</strong> your outline is sent to Google&apos;s Gemini AI (free tier), and Google may use it
            to improve its products. Don&apos;t upload anything private. Results are only saved in this browser.
          </p>

          <button type="submit">{loading ? "Reading outline..." : "Find deadlines"}</button>
        </fieldset>
      </form>
      <p>
        No outline handy?{" "}
        <button type="button" className="secondary" onClick={onSample}>
          Try the sample outline
        </button>
      </p>

      <div aria-live="polite">
        {loading && <p>This can take up to a minute.</p>}
        {error && <p className="error">{error}</p>}
      </div>
    </section>
  );
}