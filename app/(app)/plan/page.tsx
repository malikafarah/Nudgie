"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useData } from "@/components/DataProvider";
import { EnergyPicker } from "@/components/EnergyPicker";
import { AREA_KEYS, AREAS, TOPIC_AREAS, type Area } from "@/lib/areas";
import { supabase } from "@/lib/supabase";
import type { Routine } from "@/lib/types";
import { usePlanToday } from "@/lib/usePlanToday";

type Draft = Omit<Routine, "id" | "position"> & { id: string | null; key: number };

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const hasTopics = (area: Area) => (TOPIC_AREAS as readonly Area[]).includes(area);

// A place to start: about 21 hours of study, with Monday as a rest day.
// Nothing is saved until you save it. Counts run from Sunday to Saturday.
const item = (
  area: Area,
  title: string,
  per_day: number[],
  minutes: number,
  energy: number,
  topics: false | true | string = false
): Omit<Draft, "key"> => ({
  id: null,
  area,
  title,
  per_day,
  minutes,
  energy,
  from_topics: topics !== false,
  only_sections: typeof topics === "string" ? topics : null,
});
const STARTER = [
  item("gate", "GATE study", [0, 0, 1, 1, 1, 1, 0], 120, 3, true),
  item("dsa", "DSA practice", [3, 0, 2, 2, 0, 2, 0], 30, 3, true),
  item("system_design", "OOPs and low-level design", [0, 0, 0, 0, 1, 0, 0], 60, 2),
  item("gate", "GATE PYQs of the week", [0, 0, 0, 0, 0, 0, 1], 60, 3),
  item("gate", "Aptitude", [0, 0, 0, 0, 0, 0, 1], 60, 2, "Aptitude"),
  item("system_design", "System design", [0, 0, 0, 0, 0, 0, 1], 60, 2, true),
  item("dsa", "DSA revision", [0, 0, 0, 0, 0, 0, 1], 60, 2),
  item("gate", "GATE revision and weak areas", [1, 0, 0, 0, 0, 0, 0], 120, 2),
  item("gate", "Sectional test or timed PYQs", [1, 0, 0, 0, 0, 0, 0], 60, 3),
  item("gate", "Weekly review", [1, 0, 0, 0, 0, 0, 0], 30, 1),
];

const hours = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h > 0 && `${h}h`, m > 0 && `${m}m`].filter(Boolean).join(" ") || "Free";
};

export default function PlanPage() {
  const { routines, save } = useData();
  const planToday = usePlanToday();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [nextKey, setNextKey] = useState(100);
  const [draft, setDraft] = useState<Draft[]>(() =>
    (routines.length > 0
      ? [...routines].sort((a, b) => a.position - b.position)
      : STARTER
    ).map((r, key) => ({
      key,
      id: r.id,
      area: r.area,
      title: r.title,
      from_topics: r.from_topics,
      only_sections: r.only_sections,
      per_day: r.per_day,
      minutes: r.minutes,
      energy: r.energy,
    }))
  );

  const change = (key: number, values: Partial<Draft>) =>
    setDraft(draft.map((r) => (r.key === key ? { ...r, ...values } : r)));

  const totals = DAYS.map((_, day) =>
    draft.reduce((sum, r) => sum + r.per_day[day] * (r.minutes || 0), 0)
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const rows = draft.map((r, position) => ({
      area: r.area,
      title: r.title.trim(),
      from_topics: r.from_topics && hasTopics(r.area),
      only_sections: (r.from_topics && r.only_sections?.trim()) || null,
      per_day: r.per_day,
      minutes: r.minutes,
      energy: r.energy,
      position,
    }));
    const kept = draft.map((r) => r.id);
    const removed = routines.filter((r) => !kept.includes(r.id)).map((r) => r.id);

    const write = async () => {
      const existing = rows.flatMap((r, i) => (kept[i] ? [{ ...r, id: kept[i] }] : []));
      const added = rows.filter((_, i) => !kept[i]);
      for (const step of [
        existing.length > 0 && supabase.from("routines").upsert(existing),
        added.length > 0 && supabase.from("routines").insert(added),
        removed.length > 0 && supabase.from("routines").delete().in("id", removed),
      ]) {
        if (!step) continue;
        const { error } = await step;
        if (error) return { error };
      }
      return { error: null };
    };
    const saved = await save(write());
    if (saved) {
      await planToday({
        again: true,
        routines: rows.map((r, i) => ({ ...r, id: String(i) })),
      });
      router.push("/");
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="grid gap-8">
      <header className="grid gap-2">
        <h1>Weekly plan</h1>
        <p className="max-w-prose">
          Each morning, Nudgie adds the day&apos;s tasks from this plan.{" "}
          {routines.length === 0 && "Here's a starting point. Change anything you like."}
        </p>
        <ul className="text-soft max-w-prose list-disc pl-5">
          <li>Anything unfinished carries over, but never piles up.</li>
          <li>
            In the week before a college exam, exam preparation comes first. GATE, DSA
            and system design drop to one topic a day, an hour at most.
          </li>
        </ul>
      </header>

      <section aria-label="Planned time each day">
        <ul className="grid grid-cols-4 gap-x-4 gap-y-2 sm:grid-cols-7">
          {DAYS.map((day, i) => (
            <li key={day} className="border-t-4 border-mango pt-1">
              <span className="block font-semibold">{day}</span>
              <span className="text-soft">{hours(totals[i])}</span>
            </li>
          ))}
        </ul>
      </section>

      {draft.map((r) => (
        <fieldset
          key={r.key}
          className="tabbed grid min-w-0 gap-4 py-1 pl-4"
          style={{ "--area": AREAS[r.area].color } as React.CSSProperties}
        >
          <legend className="sr-only">{r.title || "New item"}</legend>
          <div className="grid gap-3 sm:grid-cols-[1fr_11rem_7rem]">
            <label className="font-semibold">
              What
              <input
                className="field mt-1 font-normal"
                value={r.title}
                onChange={(e) => change(r.key, { title: e.target.value })}
                pattern=".*\S.*"
                title="Type a few words"
                required
              />
            </label>
            <label className="font-semibold">
              Area
              <select
                className="field mt-1 font-normal"
                value={r.area}
                onChange={(e) => change(r.key, { area: e.target.value as Area })}
              >
                {AREA_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {AREAS[key].label}
                  </option>
                ))}
              </select>
            </label>
            <label className="font-semibold">
              Minutes each
              <input
                className="field mt-1 font-normal"
                type="number"
                min={5}
                max={600}
                value={r.minutes || ""}
                onChange={(e) => change(r.key, { minutes: Number(e.target.value) })}
                required
              />
            </label>
          </div>
          {hasTopics(r.area) && (
            <label className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                className="size-5 shrink-0"
                checked={r.from_topics}
                onChange={(e) => {
                  const from_topics = e.target.checked;
                  change(r.key, {
                    from_topics,
                    per_day: from_topics ? r.per_day : r.per_day.map((n) => Math.min(n, 1)),
                  });
                }}
              />
              Take the next ones from my {AREAS[r.area].label} topics
            </label>
          )}
          {hasTopics(r.area) && r.from_topics && (
            <label className="font-semibold sm:max-w-md">
              Only sections starting with (optional)
              <input
                className="field mt-1 font-normal"
                value={r.only_sections ?? ""}
                onChange={(e) => change(r.key, { only_sections: e.target.value })}
              />
            </label>
          )}
          <div
            role="group"
            aria-label={`How many each day: ${r.title}`}
            className="grid grid-cols-7 gap-1 sm:max-w-md sm:gap-2"
          >
            {DAYS.map((day, i) => {
              const set = (count: number) =>
                change(r.key, {
                  per_day: r.per_day.map((n, d) => (d === i ? count : n)),
                });
              return r.from_topics && hasTopics(r.area) ? (
                <label key={day} className="text-center text-[0.9rem]">
                  {day}
                  <select
                    className="field px-1 text-center"
                    value={r.per_day[i]}
                    onChange={(e) => set(Number(e.target.value))}
                  >
                    {Array.from({ length: 11 }, (_, n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              ) : (
                <button
                  key={day}
                  type="button"
                  className="choice px-0"
                  aria-pressed={r.per_day[i] > 0}
                  onClick={() => set(r.per_day[i] > 0 ? 0 : 1)}
                >
                  {day}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <EnergyPicker
              label="Energy it takes"
              value={r.energy}
              onChange={(energy) => change(r.key, { energy })}
            />
            <button
              type="button"
              className="link text-alert min-h-11"
              aria-label={`Remove ${r.title || "this item"}`}
              onClick={() => setDraft(draft.filter((other) => other.key !== r.key))}
            >
              Remove
            </button>
          </div>
        </fieldset>
      ))}

      <div className="flex flex-wrap gap-3">
        <button className="btn btn-main" disabled={busy}>
          Save and plan today
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setDraft([
              ...draft,
              {
                key: nextKey,
                id: null,
                area: "college",
                title: "",
                from_topics: false,
                only_sections: null,
                per_day: [0, 0, 0, 0, 0, 0, 0],
                minutes: 45,
                energy: 2,
              },
            ]);
            setNextKey(nextKey + 1);
          }}
        >
          Add another
        </button>
      </div>
    </form>
  );
}
