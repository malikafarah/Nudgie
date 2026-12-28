"use client";
import FullCalendar from "@fullcalendar/react";
import interactionPlugin from "@fullcalendar/react/interaction";
import classicTheme from "@fullcalendar/react/themes/classic";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "@fullcalendar/react/themes/classic/palette.css";
import { useState } from "react";
import { useData } from "@/components/DataProvider";
import { EventDialog } from "@/components/EventDialog";
import { AREAS } from "@/lib/areas";
import { supabase } from "@/lib/supabase";
import type { PlannedEvent } from "@/lib/types";

type Editing = { event?: PlannedEvent; start: Date; end: Date };

const oneHourAfter = (date: Date) => new Date(date.getTime() + 60 * 60 * 1000);

export default function CalendarPage() {
  const { events, save } = useData();
  const [editing, setEditing] = useState<Editing | null>(null);
  // Seven columns are too narrow to read on a phone.
  const [isPhone] = useState(() => window.matchMedia("(max-width: 767px)").matches);

  const addNext = () => {
    const start = new Date();
    start.setHours(start.getHours() + 1, 0, 0, 0);
    setEditing({ start, end: oneHourAfter(start) });
  };

  const move = async (
    id: string,
    start: Date | null,
    end: Date | null,
    revert: () => void
  ) => {
    if (!start) return;
    const saved = await save(
      supabase
        .from("events")
        .update({
          starts_at: start.toISOString(),
          ends_at: (end ?? oneHourAfter(start)).toISOString(),
        })
        .eq("id", id),
      { text: "Event moved." }
    );
    if (!saved) revert();
  };

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-4">
        <h1>Calendar</h1>
        <button className="btn" onClick={addNext}>
          Add event
        </button>
      </div>
      <FullCalendar
        plugins={[timeGridPlugin, interactionPlugin, classicTheme]}
        initialView={isPhone ? "threeDays" : "timeGridWeek"}
        views={{ threeDays: { type: "timeGrid", duration: { days: 3 } } }}
        headerToolbar={{ start: "title", center: "", end: "today prev,next" }}
        height={isPhone ? "calc(100dvh - 15.5rem)" : "calc(100dvh - 8rem)"}
        allDaySlot={false}
        scrollTime="08:00"
        nowIndicator
        editable
        selectable
        selectMinDistance={5}
        events={events.map((e) => ({
          id: e.id,
          title: e.is_exam ? `Exam: ${e.title}` : e.title,
          start: e.starts_at,
          end: e.ends_at,
          color: `color-mix(in srgb, ${AREAS[e.area].color} 45%, white)`,
          contrastColor: "#1d2a6b",
        }))}
        dateClick={({ date }) =>
          setEditing({ start: date, end: oneHourAfter(date) })
        }
        select={({ start, end }) => setEditing({ start, end })}
        eventClick={({ event }) => {
          const found = events.find((e) => e.id === event.id);
          if (!found) return;
          setEditing({
            event: found,
            start: new Date(found.starts_at),
            end: new Date(found.ends_at),
          });
        }}
        eventDrop={({ event, revert }) => move(event.id, event.start, event.end, revert)}
        eventResize={({ event, revert }) =>
          move(event.id, event.start, event.end, revert)
        }
      />
      <ul className="text-soft flex flex-wrap gap-x-4 gap-y-1">
        {Object.values(AREAS).map(({ label, color }) => (
          <li key={label} className="flex items-center gap-2">
            <span className="h-4 w-1.5 rounded-sm" style={{ background: color }} />
            {label}
          </li>
        ))}
      </ul>
      {editing && <EventDialog {...editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
