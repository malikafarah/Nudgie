"use client";
import { useState } from "react";
import type { Area } from "@/lib/areas";
import { supabase } from "@/lib/supabase";
import type { Task } from "@/lib/types";
import { useSaved } from "@/lib/useSaved";
import { AreaPicker } from "./AreaPicker";
import { useData } from "./DataProvider";
import { Dialog } from "./Dialog";
import { EnergyPicker } from "./EnergyPicker";

const MAX_MUST_DOS = 3;

// Adds a task, or edits the one passed in.
export function TaskDialog({ task, onClose }: { task?: Task; onClose: () => void }) {
  const { tasks, today, save } = useData();
  const [lastArea, setLastArea] = useSaved<Area>("last-area", "dsa");
  const [title, setTitle] = useState(task?.title ?? "");
  const [area, setArea] = useState<Area>(task?.area ?? lastArea);
  const [minutes, setMinutes] = useState(String(task?.minutes ?? 30));
  const [energy, setEnergy] = useState(task?.energy ?? 2);
  const [dueDate, setDueDate] = useState(task?.due_date ?? "");
  const [mustDo, setMustDo] = useState(task?.must_do ?? false);
  const [busy, setBusy] = useState(false);

  const otherMustDos = tasks.filter(
    (t) => t.must_do && !t.completed_at && t.id !== task?.id
  ).length;
  const mustDosFull = otherMustDos >= MAX_MUST_DOS;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const values = {
      title: title.trim(),
      area,
      minutes: Number(minutes),
      energy,
      due_date: dueDate || null,
      must_do: mustDo,
    };
    const change = task
      ? supabase.from("tasks").update(values).eq("id", task.id)
      : supabase.from("tasks").insert(values);
    const saved = await save(change, {
      text: task ? "Changes saved." : "Task added.",
    });
    setBusy(false);
    if (saved) {
      setLastArea(area);
      onClose();
    }
  };

  const remove = async () => {
    if (!task) return;
    const deleted = await save(
      supabase.from("tasks").delete().eq("id", task.id),
      {
        text: "Task deleted.",
        undo: () => save(supabase.from("tasks").insert(task)),
      }
    );
    if (deleted) onClose();
  };

  return (
    <Dialog title={task ? "Edit task" : "Add task"} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        <label className="font-semibold">
          What needs doing?
          <input
            className="field mt-1 font-normal"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            pattern=".*\S.*"
            title="Type a few words"
            required
            autoFocus
          />
        </label>
        <AreaPicker value={area} onChange={setArea} />
        <details open={Boolean(task)}>
          <summary className="link min-h-11 content-center">
            Time, energy and due date
          </summary>
          <div className="grid gap-4 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <label className="font-semibold">
                Minutes
                <input
                  className="field mt-1 font-normal"
                  type="number"
                  min={1}
                  max={600}
                  value={minutes}
                  onChange={(e) => setMinutes(e.target.value)}
                  required
                />
              </label>
              <label className="font-semibold">
                Due date
                <input
                  className="field mt-1 font-normal"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </label>
            </div>
            {dueDate !== today && (
              <button
                type="button"
                className="link -mt-3 min-h-11 justify-self-start"
                onClick={() => setDueDate(today)}
              >
                Due today
              </button>
            )}
            <EnergyPicker label="Energy it takes" value={energy} onChange={setEnergy} />
            <div>
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={mustDo}
                  disabled={mustDosFull && !mustDo}
                  onChange={(e) => setMustDo(e.target.checked)}
                />
                This is a must-do
              </label>
              {mustDosFull && !mustDo && (
                <p className="text-soft">
                  You already have {MAX_MUST_DOS}. Finish or unmark one first.
                </p>
              )}
            </div>
          </div>
        </details>
        <div className="flex justify-between gap-3">
          <button className="btn btn-main flex-1" disabled={busy}>
            {task ? "Save changes" : "Add task"}
          </button>
          {task && (
            <button type="button" className="btn btn-danger" onClick={remove}>
              Delete
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
