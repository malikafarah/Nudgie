"use client";
import { useState } from "react";
import { useData } from "@/components/DataProvider";
import { ImportDialog } from "@/components/ImportDialog";
import { TopicDialog } from "@/components/TopicDialog";
import { AREAS, TOPIC_AREAS, type TopicArea } from "@/lib/areas";
import { describeDate } from "@/lib/dates";
import { supabase } from "@/lib/supabase";
import type { Topic } from "@/lib/types";
import { useSaved } from "@/lib/useSaved";

export default function TopicsPage() {
  const { topics, today, save } = useData();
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
  const opened = topics.find((t) => t.id === openId);

  const sections = new Map<string, Topic[]>();
  for (const topic of shown) {
    const name = topic.area === area ? topic.section : `From DSA: ${topic.section}`;
    sections.set(name, [...(sections.get(name) ?? []), topic]);
  }

  const status = (t: Topic) => {
    if (t.status === "not_started") return "Not started";
    const how = t.status === "alone" ? "Solved alone" : "Needed a hint";
    if (!t.next_revision) return `${how}, revision finished`;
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
            ? `${solved} of ${shown.length} solved alone.`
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
              {area === "dsa" && (
                <button
                  className="link min-h-11"
                  onClick={() => countForGate(list, !allForGate)}
                >
                  {allForGate
                    ? "Stop counting this section for GATE"
                    : "Count this section for GATE too"}
                </button>
              )}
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
