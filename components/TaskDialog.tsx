"use client";
import { useState } from "react";
import type { Area } from "@/lib/areas";
import { MAX_MUST_DOS } from "@/lib/planDay";
import { supabase } from "@/lib/supabase";
import type { Task } from "@/lib/types";
import { AreaPicker } from "./AreaPicker";
import { useData } from "./DataProvider";
import { Dialog } from "./Dialog";
import { EnergyPicker } from "./EnergyPicker";

export function TaskDialog({ task, onClose }: { task: Task; onClose: () => void }) {
  const { tasks, today, save } = useData();
  const [title, setTitle] = useState(task.title);
  const [area, setArea] = useState<Area>(task.area);
  const [minutes, setMinutes] = useState(String(task.minutes));
  const [energy, setEnergy] = useState(task.energy);
  const [dueDate, setDueDate] = useState(task.due_date ?? "");
  const [mustDo, setMustDo] = useState(task.must_do);
  const [busy, setBusy] = useState(false);

  const otherMustDos = tasks.filter(
    (t) => t.must_do && !t.completed_at && t.id !== task.id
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
      auto: false, // you changed it, so the weekly plan leaves it alone
    };
    const saved = await save(
      supabase.from("tasks").update(values).eq("id", task.id),
      { text: "Changes saved." }
    );
    setBusy(false);
    if (saved) onClose();
  };

  const remove = async () => {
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
    <Dialog title="Edit task" onClose={onClose}>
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
        <div className="flex justify-between gap-3">
          <button className="btn btn-main flex-1" disabled={busy}>
            Save changes
          </button>
          <button type="button" className="btn btn-danger" onClick={remove}>
            Delete
          </button>
        </div>
      </form>
    </Dialog>
  );
}
