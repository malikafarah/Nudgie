"use client";
import { useState } from "react";
import type { Area } from "@/lib/areas";
import { toLocalDate, toLocalTime } from "@/lib/dates";
import { supabase } from "@/lib/supabase";
import type { PlannedEvent } from "@/lib/types";
import { AreaPicker } from "./AreaPicker";
import { useData } from "./DataProvider";
import { Dialog } from "./Dialog";

// Adds an event at the given time, or edits the one passed in.
export function EventDialog({
  event,
  start,
  end,
  onClose,
}: {
  event?: PlannedEvent;
  start: Date;
  end: Date;
  onClose: () => void;
}) {
  const { save } = useData();
  const [title, setTitle] = useState(event?.title ?? "");
  const [area, setArea] = useState<Area>(event?.area ?? "college");
  const [startDate, setStartDate] = useState(toLocalDate(start));
  const [startTime, setStartTime] = useState(toLocalTime(start));
  const [endDate, setEndDate] = useState(toLocalDate(end));
  const [endTime, setEndTime] = useState(toLocalTime(end));
  const [isExam, setIsExam] = useState(event?.is_exam ?? false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const starts = new Date(`${startDate}T${startTime}`);
    const ends = new Date(`${endDate}T${endTime}`);
    if (ends <= starts) {
      setError("The end has to be after the start.");
      return;
    }
    setError("");
    setBusy(true);
    const values = {
      title: title.trim(),
      area,
      starts_at: starts.toISOString(),
      ends_at: ends.toISOString(),
      is_exam: isExam && area === "college",
    };
    const saved = await save(
      event
        ? supabase.from("events").update(values).eq("id", event.id)
        : supabase.from("events").insert(values),
      { text: event ? "Changes saved." : "Event added." }
    );
    setBusy(false);
    if (saved) onClose();
  };

  const remove = async () => {
    if (!event) return;
    const deleted = await save(supabase.from("events").delete().eq("id", event.id), {
      text: "Event deleted.",
      undo: () => save(supabase.from("events").insert(event)),
    });
    if (deleted) onClose();
  };

  return (
    <Dialog title={event ? "Edit event" : "Add event"} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        <label className="font-semibold">
          What&apos;s happening?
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
        {area === "college" && (
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              className="size-5"
              checked={isExam}
              onChange={(e) => setIsExam(e.target.checked)}
            />
            This is an exam
          </label>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="font-semibold">
            Starts
            <input
              type="date"
              className="field mt-1 font-normal"
              value={startDate}
              onChange={(e) => {
                // Move the end along, so a one-day event stays on one day.
                if (endDate === startDate) setEndDate(e.target.value);
                setStartDate(e.target.value);
              }}
              required
            />
          </label>
          <label className="font-semibold">
            Start time
            <input
              type="time"
              className="field mt-1 font-normal"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
          </label>
          <label className="font-semibold">
            Ends
            <input
              type="date"
              className="field mt-1 font-normal"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              required
            />
          </label>
          <label className="font-semibold">
            End time
            <input
              type="time"
              className="field mt-1 font-normal"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </label>
        </div>
        {error && <p role="alert" className="text-alert">{error}</p>}
        <div className="flex gap-3">
          <button className="btn btn-main flex-1" disabled={busy}>
            {event ? "Save changes" : "Add event"}
          </button>
          {event && (
            <button type="button" className="btn btn-danger" onClick={remove}>
              Delete
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
