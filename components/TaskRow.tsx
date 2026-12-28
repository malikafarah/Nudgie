"use client";
import { useState } from "react";
import { AREAS } from "@/lib/areas";
import { describeDate } from "@/lib/dates";
import type { Task } from "@/lib/types";
import { useFinish } from "@/lib/useFinish";
import { useData } from "./DataProvider";
import { TaskDialog } from "./TaskDialog";

export function TaskRow({
  task,
  onStart,
}: {
  task: Task;
  onStart: (id: string) => void;
}) {
  const { today, topics } = useData();
  const { finish } = useFinish();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const topic = topics.find((t) => t.id === task.topic_id);
  const late = task.due_date !== null && task.due_date < today;

  return (
    <li
      className="tabbed my-2 flex items-center gap-2"
      style={{ "--area": AREAS[task.area].color } as React.CSSProperties}
    >
      <button
        className="min-h-12 min-w-0 flex-1 text-left leading-snug"
        onClick={() => setEditing(true)}
      >
        <span className="block break-words">{task.title}</span>
        <span className="text-soft text-[0.9rem]">
          {topic && <span className="block">{topic.section}</span>}
          {AREAS[task.area].label}, {task.minutes} min
          {task.due_date && (
            <span className={late ? "text-alert font-semibold" : ""}>
              {". "}
              {describeDate(task.due_date, today)}
            </span>
          )}
        </span>
      </button>
      {task.topic_id ? (
        // Finishing a topic needs an answer: solved alone, or with a hint?
        <button
          className="btn"
          aria-label={`Start ${task.title}`}
          onClick={() => onStart(task.id)}
        >
          Start
        </button>
      ) : (
        <button
          className="btn"
          aria-label={`Mark ${task.title} as done`}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await finish({ taskId: task.id });
            setBusy(false);
          }}
        >
          Done
        </button>
      )}
      {editing && <TaskDialog task={task} onClose={() => setEditing(false)} />}
    </li>
  );
}
