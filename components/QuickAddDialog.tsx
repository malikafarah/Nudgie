"use client";
import { useState } from "react";
import { AREA_KEYS, AREAS, type Area } from "@/lib/areas";
import { describeDate } from "@/lib/dates";
import { parseTasks } from "@/lib/parseTask";
import { MAX_MUST_DOS } from "@/lib/planDay";
import { supabase } from "@/lib/supabase";
import { useSaved } from "@/lib/useSaved";
import { useData } from "./DataProvider";
import { Dialog } from "./Dialog";

// Type or paste anything. Nudgie works out the area, time and date.
export function QuickAddDialog({ onClose }: { onClose: () => void }) {
  const { tasks, today, save } = useData();
  const [text, setText] = useState("");
  const [lastArea, setLastArea] = useSaved<Area>("last-area", "dsa");
  // Areas picked by hand, by the title they belong to.
  const [picked, setPicked] = useState<Record<string, Area>>({});
  const [busy, setBusy] = useState(false);

  const parsed = parseTasks(text);
  const room =
    MAX_MUST_DOS - tasks.filter((t) => t.must_do && !t.completed_at).length;
  const wanted = parsed.filter((t) => t.must_do);
  const allowed = wanted.slice(0, Math.max(0, room));
  const found = parsed.map((t) => ({ ...t, must_do: allowed.includes(t) }));
  const areaOf = (task: (typeof found)[number]) =>
    picked[task.title] ?? task.area ?? lastArea;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (found.length === 0) return;
    setBusy(true);
    const rows = found.map((task) => ({ ...task, area: areaOf(task) }));
    const saved = await save(supabase.from("tasks").insert(rows), {
      text: rows.length === 1 ? "Task added." : `${rows.length} tasks added.`,
    });
    setBusy(false);
    if (saved) {
      setLastArea(rows[rows.length - 1].area);
      onClose();
    }
  };

  return (
    <Dialog title="Add tasks" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        <label className="font-semibold">
          What needs doing?
          <textarea
            className="field mt-1 font-normal"
            rows={4}
            value={text}
            placeholder={"leg day tomorrow 45 min\nDBMS assignment by friday 2h !"}
            onChange={(e) => setText(e.target.value)}
            autoFocus
          />
          <span className="text-soft font-normal">
            One per line. Say when, how long, and add ! for a must-do.
          </span>
        </label>

        {found.length > 0 && (
          <ul aria-label="How Nudgie sorted it">
            {found.map((task, i) => (
              <li
                key={i}
                className="tabbed my-2 flex items-center justify-between gap-3"
                style={{ "--area": AREAS[areaOf(task)].color } as React.CSSProperties}
              >
                <span className="min-w-0 leading-snug">
                  <span className="block break-words">{task.title}</span>
                  <span className="text-soft text-[0.9rem]">
                    {task.minutes} min
                    {task.due_date && `, ${describeDate(task.due_date, today)}`}
                    {task.must_do && ", must-do"}
                  </span>
                </span>
                <select
                  className="field w-36 shrink-0"
                  aria-label={`Area for ${task.title}`}
                  value={areaOf(task)}
                  onChange={(e) =>
                    setPicked({ ...picked, [task.title]: e.target.value as Area })
                  }
                >
                  {AREA_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {AREAS[key].label}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        )}
        {wanted.length > allowed.length && (
          <p className="text-soft">
            You can have {MAX_MUST_DOS} must-dos at a time, so some were left as normal
            tasks.
          </p>
        )}
        <button className="btn btn-main" disabled={busy || found.length === 0}>
          {found.length > 1 ? `Add ${found.length} tasks` : "Add task"}
        </button>
      </form>
    </Dialog>
  );
}
