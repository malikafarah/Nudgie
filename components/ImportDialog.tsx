"use client";
import { useState } from "react";
import { AREAS, type TopicArea } from "@/lib/areas";
import { parseTopics } from "@/lib/importTopics";
import { supabase } from "@/lib/supabase";
import { useData } from "./DataProvider";
import { Dialog } from "./Dialog";

// Adds many topics at once from a CSV file or cells pasted from a spreadsheet.
export function ImportDialog({ area, onClose }: { area: TopicArea; onClose: () => void }) {
  const { topics, save } = useData();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const mine = topics.filter((t) => t.area === area);
  const nameOf = (t: { section: string; title: string }) => `${t.section}\n${t.title}`;
  const known = new Set(mine.map(nameOf));
  const parsed = parseTopics(text);
  // Leave out anything already here, or listed twice in the file.
  const fresh = parsed.topics.filter((t) => {
    if (known.has(nameOf(t))) return false;
    known.add(nameOf(t));
    return true;
  });
  const repeats = parsed.topics.length - fresh.length;

  const add = async () => {
    setBusy(true);
    const start = Math.max(-1, ...mine.map((t) => t.position)) + 1;
    const saved = await save(
      supabase
        .from("topics")
        .insert(fresh.map((t, i) => ({ ...t, area, position: start + i }))),
      { text: `${fresh.length} topics added.` }
    );
    setBusy(false);
    if (saved) onClose();
  };

  return (
    <Dialog title={`Add ${AREAS[area].label} topics`} onClose={onClose}>
      <div className="grid gap-4">
        <p>
          Copy the cells from your spreadsheet and paste them here, or choose a CSV
          file. The first row must name the columns: section, title and, if you
          have links, url. Nudgie works through them in this order.
        </p>
        <label className="font-semibold">
          CSV file
          <input
            type="file"
            accept=".csv,.tsv,.txt,text/csv"
            className="field mt-1 font-normal"
            onChange={async (e) => setText((await e.target.files?.[0]?.text()) ?? "")}
          />
        </label>
        <label className="font-semibold">
          Or paste here
          <textarea
            className="field mt-1 font-normal"
            rows={7}
            value={text}
            placeholder={"section,title,url\nArrays,Two Sum,https://example.com"}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        {text.trim() !== "" && (
          <p role="status" className={parsed.error ? "text-alert" : ""}>
            {parsed.error ??
              `${fresh.length} new topics found.${
                repeats > 0 ? ` ${repeats} repeats will be left out.` : ""
              }`}
          </p>
        )}
        <button
          className="btn btn-main"
          disabled={busy || Boolean(parsed.error) || fresh.length === 0}
          onClick={add}
        >
          Add topics
        </button>
      </div>
    </Dialog>
  );
}
