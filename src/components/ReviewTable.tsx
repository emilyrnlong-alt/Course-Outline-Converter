"use client";

import { formatDate, getDueDate, type Term } from "@/lib/dates";
import { getCourseFlags, getCourses, getCourseTotal, getRowFlags, type Flag } from "@/lib/rules";
import { TYPES, type Assessment } from "@/lib/schema";

type Props = { items: Assessment[]; term: Term; onChange: (items: Assessment[]) => void };

// icon + text, so flags don't depend on color
function Flags({ flags }: { flags: Flag[] }) {
  return (
    <ul className="flags">
      {flags.map((flag, i) => (
        <li key={i} className={flag.level}>
          <span className="icon" aria-hidden="true">{flag.level === "warning" ? "!" : "i"}</span>
          {flag.level === "warning" ? <span className="hidden">Warning: </span> : <span className="hidden">Note: </span>}
          {flag.text}
        </li>
      ))}
    </ul>
  );
}

// empty box = null
function toNumber(value: string): number | null {
  return value === "" ? null : Number(value);
}

export default function ReviewTable({ items, term, onChange }: Props) {
  function update(index: number, changes: Partial<Assessment>) {
    const copy = [...items];
    copy[index] = { ...copy[index], ...changes };
    onChange(copy);
  }

  return (
    <section>
      <h2>3. Check the deadlines</h2>
      <p className="help">The AI can make mistakes. Compare each row with the outline and fix anything wrong.</p>

      {getCourses(items).map((course) => {
        const courseItems = items.filter((item) => item.course === course);
        return (
          <div key={course}>
            <h3>
              {course} (total {getCourseTotal(courseItems)}%)
            </h3>
            <Flags flags={getCourseFlags(courseItems)} />

            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Type</th>
                    <th>Due date</th>
                    <th>Week</th>
                    <th>Outline says</th>
                    <th>Weight %</th>
                    <th>Counts best</th>
                    <th>Checks</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, i) => {
                    if (item.course !== course) return null;
                    const flags = getRowFlags(item);
                    const date = getDueDate(item, term);
                    return (
                      <tr key={i}>
                        <td>
                          <input aria-label="Title" value={item.title} onChange={(e) => update(i, { title: e.target.value })} />
                        </td>
                        <td>
                          <select aria-label="Type" value={item.type} onChange={(e) => update(i, { type: e.target.value as Assessment["type"] })}>
                            {TYPES.map((t) => (
                              <option key={t}>{t}</option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input aria-label="Due date" type="date" value={item.dueDate ?? ""} onChange={(e) => update(i, { dueDate: e.target.value || null })} />
                          {!item.dueDate && date && <div className="help">about {formatDate(date)}</div>}
                        </td>
                        <td>
                          <input aria-label="Week" className="small" type="number" min={1} value={item.dueWeek ?? ""} onChange={(e) => update(i, { dueWeek: toNumber(e.target.value) })} />
                        </td>
                        <td className="help">{item.dateText}</td>
                        <td>
                          <input aria-label="Weight" className="small" type="number" step="any" value={item.weightPercent ?? ""} onChange={(e) => update(i, { weightPercent: toNumber(e.target.value) })} />
                        </td>
                        <td>
                          <input aria-label="Counts best" className="small" type="number" min={1} value={item.countBest ?? ""} onChange={(e) => update(i, { countBest: toNumber(e.target.value) })} />
                        </td>
                        <td>{flags.length > 0 ? <Flags flags={flags} /> : "OK"}</td>
                        <td>
                          <button className="link" onClick={() => onChange(items.filter((_, j) => j !== i))}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <button className="secondary" onClick={() => onChange([...items, { course: course, title: "New item", type: "assignment", dueDate: null, dueWeek: null, dateText: "", weightPercent: null, countBest: null, notes: "" }])}>
              + Add a row
            </button>
          </div>
        );
      })}
    </section>
  );
}