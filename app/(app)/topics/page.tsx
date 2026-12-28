"use client";
import { useState } from "react";
import { useData } from "@/components/DataProvider";
import { ImportDialog } from "@/components/ImportDialog";
import { TopicDialog } from "@/components/TopicDialog";
import { AREAS, TOPIC_AREAS, type TopicArea } from "@/lib/areas";
import { describeDate } from "@/lib/dates";
import { finishDate } from "@/lib/planDay";
import { supabase } from "@/lib/supabase";
import type { Topic } from "@/lib/types";
import { useSaved } from "@/lib/useSaved";

export default function TopicsPage() {
  const { topics, routines, today, save } = useData();
  const [area, setArea] = useSaved<TopicArea>("topic-area", "dsa");
  const [importing, setImporting] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const byPosition = (a: Topic, b: Topic) => a.position - b.position;
  const own = topics.filter((t) => t.area === area).sort(byPosition);
  // DSA topics that count for GATE show up under GATE as well.
  const shared =
    area === "gate"
      ? topics.filter((t) => t.area === "dsa" && t.counts_for_gate).sort(byPosition)
      : [];
  const shown = [...own, ...shared];
  const solved = shown.filter((t) => t.status === "alone").length;
  const finish = finishDate(area, routines, topics, today);
  const opened = topics.find((t) => t.id === openId);

  const sections = new Map<string, Topic[]>();
  for (const topic of shown) {
    const name = topic.area === area ? topic.section : `From DSA: ${topic.section}`;
    sections.set(name, [...(sections.get(name) ?? []), topic]);
  }

  const status = (t: Topic) => {
    if (t.status === "not_started") return "Not started";
    if (!t.revise) return "Done";
    const how = t.status === "alone" ? "Solved alone" : "Needed a hint";
    if (!t.next_revision) return t.stage === 0 ? "Already known" : `${how}, revision finished`;
    return t.next_revision <= today
      ? `${how}, revision due`
      : `${how}, back ${describeDate(t.next_revision, today).toLowerCase()}`;
  };

  const countForGate = (list: Topic[], counts_for_gate: boolean) =>
    save(
      supabase
        .from("topics")
        .update({ counts_for_gate })
        .eq("area", "dsa")
        .eq("section", list[0].section),
      { text: counts_for_gate ? "Now counts for GATE." : "No longer counts for GATE." }
    );

  // For sections you learnt before Nudgie: done, with no revision planned.
  const skipSection = (list: Topic[]) => {
    const ids = list.filter((t) => t.status === "not_started").map((t) => t.id);
    const setStatus = (status: Topic["status"]) =>
      supabase.from("topics").update({ status }).in("id", ids);
    return save(setStatus("alone"), {
      text: `${ids.length} topics marked as known.`,
      undo: () => save(setStatus("not_started")),
    });
  };

  return (
    <div className="grid gap-6">
      <h1>Topics</h1>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Area">
        {TOPIC_AREAS.map((key) => (
          <button
            key={key}
            className="choice"
            aria-pressed={area === key}
            onClick={() => setArea(key)}
          >
            {AREAS[key].label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>
          {shown.length > 0
            ? `${solved} of ${shown.length} done.${
                finish
                  ? ` At your planned pace, you'll finish around ${finish.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.`
                  : ""
              }`
            : `No ${AREAS[area].label} topics yet. Paste in your list to start tracking it.`}
        </p>
        <button className="btn" onClick={() => setImporting(true)}>
          Add topics
        </button>
      </div>

      <div className="border-t border-line">
        {[...sections].map(([name, list]) => {
          const done = list.filter((t) => t.status === "alone").length;
          const percent = Math.round((done / list.length) * 100);
          const allForGate = list.every((t) => t.counts_for_gate);
          return (
            <details key={`${area}-${name}`} className="border-b border-line">
              <summary className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-4">
                <span className="font-semibold">{name}</span>
                <span className="text-soft">
                  {percent}% ({done} of {list.length})
                </span>
                <span className="col-span-2 h-2 bg-line" aria-hidden="true">
                  <span
                    className="block h-full"
                    style={{ width: `${percent}%`, background: AREAS[list[0].area].color }}
                  />
                </span>
              </summary>
              <div className="flex flex-wrap gap-x-6">
                {list.some((t) => t.status === "not_started") && (
                  <button className="link min-h-11" onClick={() => skipSection(list)}>
                    I already know this section
                  </button>
                )}
                {area === "dsa" && (
                  <button
                    className="link min-h-11"
                    onClick={() => countForGate(list, !allForGate)}
                  >
                    {allForGate ? "Stop counting for GATE" : "Count for GATE too"}
                  </button>
                )}
              </div>
              <ul className="pb-3">
                {list.map((t) => (
                  <li
                    key={t.id}
                    className="tabbed my-1"
                    style={
                      {
                        "--area":
                          t.status === "not_started" ? undefined : AREAS[t.area].color,
                      } as React.CSSProperties
                    }
                  >
                    <button
                      className="min-h-12 w-full py-1 text-left leading-snug"
                      onClick={() => setOpenId(t.id)}
                    >
                      <span className="block break-words">{t.title}</span>
                      <span className="text-soft text-[0.9rem]">{status(t)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          );
        })}
      </div>

      {importing && <ImportDialog area={area} onClose={() => setImporting(false)} />}
      {opened && <TopicDialog topic={opened} onClose={() => setOpenId(null)} />}
    </div>
  );
}
