"use client";
import Link from "next/link";
import { useState } from "react";
import { useData } from "@/components/DataProvider";
import { EnergyPicker } from "@/components/EnergyPicker";
import { NudgeCard } from "@/components/NudgeCard";
import { Nudgie } from "@/components/Nudgie";
import { TaskRow } from "@/components/TaskRow";
import { AREAS } from "@/lib/areas";
import { toLocalDate } from "@/lib/dates";
import { buildCandidates, hasExamWithin7Days, rankTasks } from "@/lib/pickNext";
import type { Task } from "@/lib/types";
import { useSaved } from "@/lib/useSaved";

const FREE_TIMES = [15, 30, 45, 60, 90, 120];

export default function TodayPage() {
  const { tasks, topics, events, routines, today } = useData();
  const [freeMinutes, setFreeMinutes] = useSaved("free-minutes", 45);
  const [energy, setEnergy] = useSaved("energy", 2);
  const [skipped, setSkipped] = useSaved("skipped", { date: today, ids: [] as string[] });
  const [startedId, setStartedId] = useSaved<string | null>("started", null);
  const [swaps, setSwaps] = useState(0);

  const context = {
    freeMinutes: freeMinutes === 120 ? Infinity : freeMinutes, // "120+"
    energy,
    today,
    examWithin7Days: hasExamWithin7Days(events),
  };
  const candidates = buildCandidates(tasks, topics, today);
  const skippedToday = skipped.date === today ? skipped.ids : [];
  const ranked = rankTasks(
    candidates.filter((c) => !skippedToday.includes(c.id)),
    context
  );
  const started = candidates.find((c) => c.id === startedId);
  const item = started ?? ranked[swaps % (ranked.length || 1)];

  const open = tasks.filter((t) => !t.completed_at);
  const byDueDate = (a: Task, b: Task) =>
    (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999");
  const mustDos = open.filter((t) => t.must_do).sort(byDueDate);
  const others = open.filter((t) => !t.must_do).sort(byDueDate);
  const doneCount = tasks.length - open.length;
  const revisions = candidates.filter((c) => c.kind === "revision");
  const eventsToday = events
    .filter((e) => toLocalDate(new Date(e.starts_at)) === today)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  const start = (id: string) => {
    setStartedId(id);
    window.scrollTo({ top: 0 }); // the card is at the top
  };

  const time = (iso: string) =>
    new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

  return (
    <div className="grid gap-8">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h1>
          {new Date(`${today}T00:00`).toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
        </h1>
        <div className="flex items-center gap-x-6">
          {doneCount > 0 && <p className="text-soft">{doneCount} done today</p>}
          <Link href="/plan" className="link min-h-11 content-center">
            Weekly plan
          </Link>
        </div>
      </header>

      {routines.length === 0 && (
        <section className="tabbed flex flex-wrap items-center justify-between gap-3 py-1">
          <p className="max-w-prose">
            Set up your week once and I&apos;ll add your tasks every morning.
          </p>
          <Link href="/plan" className="btn content-center">
            Set up my week
          </Link>
        </section>
      )}

      {!started && (
        <div className="flex flex-wrap gap-x-8 gap-y-4">
          <fieldset>
            <legend className="mb-1 font-semibold">Free minutes</legend>
            <div className="flex flex-wrap gap-2">
              {FREE_TIMES.map((minutes) => (
                <button
                  key={minutes}
                  className="choice px-3"
                  aria-pressed={freeMinutes === minutes}
                  onClick={() => {
                    setFreeMinutes(minutes);
                    setSwaps(0);
                  }}
                >
                  {minutes === 120 ? "120+" : minutes}
                </button>
              ))}
            </div>
          </fieldset>
          <EnergyPicker
            label="Your energy"
            value={energy}
            onChange={(level) => {
              setEnergy(level);
              setSwaps(0);
            }}
          />
        </div>
      )}

      {item ? (
        <NudgeCard
          item={item}
          context={context}
          started={Boolean(started)}
          canSwap={ranked.length > 1}
          onStart={() => start(item.id)}
          onStop={() => setStartedId(null)}
          onSwap={() => setSwaps(swaps + 1)}
          onSkip={() => {
            setSkipped({ date: today, ids: [...skippedToday, item.id] });
            setSwaps(0);
          }}
          onFinished={() => {
            setStartedId(null);
            setSwaps(0);
          }}
        />
      ) : (
        <div className="flex items-center gap-4">
          <Nudgie className="w-20 shrink-0" />
          <div>
            {candidates.length === 0 ? (
              <p>Nothing to nudge you about right now. Add something and I&apos;ll sort it.</p>
            ) : candidates.every((c) => skippedToday.includes(c.id)) ? (
              <p>You&apos;ve skipped everything for today.</p>
            ) : (
              <p>Nothing left fits in {freeMinutes} minutes. Pick a longer time.</p>
            )}
            {skippedToday.length > 0 && (
              <button
                className="link min-h-11"
                onClick={() => setSkipped({ date: today, ids: [] })}
              >
                Bring back what I skipped
              </button>
            )}
          </div>
        </div>
      )}

      <div className="grid gap-8 md:grid-cols-2">
        <div className="grid content-start gap-8">
          <section>
            <h2>Must-dos</h2>
            {mustDos.length > 0 ? (
              <ul>{mustDos.map((t) => <TaskRow key={t.id} task={t} onStart={start} />)}</ul>
            ) : (
              <p className="text-soft">
                None left. To add one, type ! after a task, or edit it.
              </p>
            )}
          </section>
          <section>
            <h2>On your calendar today</h2>
            {eventsToday.length > 0 ? (
              <ul>
                {eventsToday.map((e) => (
                  <li
                    key={e.id}
                    className="tabbed my-2 py-1"
                    style={{ "--area": AREAS[e.area].color } as React.CSSProperties}
                  >
                    <span className="block break-words">{e.title}</span>
                    <span className="text-soft text-[0.9rem]">
                      {time(e.starts_at)} to {time(e.ends_at)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-soft">Nothing planned.</p>
            )}
          </section>
          <section>
            <h2>Revision due</h2>
            {revisions.length > 0 ? (
              <ul>
                {revisions.map((c) => (
                  <li
                    key={c.id}
                    className="tabbed my-2 flex items-center justify-between gap-2"
                    style={{ "--area": AREAS[c.area].color } as React.CSSProperties}
                  >
                    <span className="min-w-0 break-words">
                      {c.title.replace("Revise: ", "")}
                    </span>
                    <button
                      className="btn"
                      aria-label={`Start revising ${c.title.replace("Revise: ", "")}`}
                      onClick={() => start(c.id)}
                    >
                      Start
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-soft">You&apos;re up to date.</p>
            )}
          </section>
        </div>
        <section>
          <h2>Everything else</h2>
          {others.length > 0 ? (
            <ul>{others.map((t) => <TaskRow key={t.id} task={t} onStart={start} />)}</ul>
          ) : (
            <p className="text-soft">No other open tasks.</p>
          )}
        </section>
      </div>
    </div>
  );
}
