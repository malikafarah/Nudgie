"use client";
import { useState } from "react";
import { resultLabels } from "@/lib/areas";
import { describeDate } from "@/lib/dates";
import { supabase } from "@/lib/supabase";
import type { Topic } from "@/lib/types";
import { useFinish } from "@/lib/useFinish";
import { useData } from "./DataProvider";
import { Dialog } from "./Dialog";

export function TopicDialog({ topic, onClose }: { topic: Topic; onClose: () => void }) {
  const { tasks, today, save } = useData();
  const { finish } = useFinish();
  const [title, setTitle] = useState(topic.title);
  const [url, setUrl] = useState(topic.url ?? "");
  const [keyIdea, setKeyIdea] = useState(topic.key_idea ?? "");
  const [forGate, setForGate] = useState(topic.counts_for_gate);
  const [busy, setBusy] = useState(false);
  const planned = tasks.some((t) => t.topic_id === topic.id && !t.completed_at);

  // Every button here saves one thing, then closes if that worked.
  const run = async (saving: Promise<boolean>) => {
    setBusy(true);
    const saved = await saving;
    setBusy(false);
    if (saved) onClose();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    run(
      save(
        supabase
          .from("topics")
          .update({
            title: title.trim(),
            url: url.trim() || null,
            key_idea: keyIdea.trim() || null,
            counts_for_gate: forGate,
          })
          .eq("id", topic.id),
        { text: "Changes saved." }
      )
    );
  };

  return (
    <Dialog title={topic.title} onClose={onClose}>
      <div className="mb-6 grid gap-3">
        <p>
          {topic.next_revision
            ? `Next revision: ${describeDate(topic.next_revision, today).toLowerCase()}.`
            : topic.status === "alone"
              ? topic.revise
                ? "Nothing left to revise."
                : "Done."
              : "Not started yet."}
        </p>
        <div className="flex flex-wrap gap-2">
          {topic.revise ? (
            <>
              <button
                className="btn"
                disabled={busy}
                onClick={() => run(finish({ topic, result: "alone" }))}
              >
                {resultLabels(topic.area).alone}
              </button>
              <button
                className="btn"
                disabled={busy}
                onClick={() => run(finish({ topic, result: "hint" }))}
              >
                {resultLabels(topic.area).hint}
              </button>
            </>
          ) : (
            topic.status === "not_started" && (
              <button
                className="btn"
                disabled={busy}
                onClick={() => run(finish({ topic }))}
              >
                Done
              </button>
            )
          )}
          {topic.url && (
            <a className="btn content-center" href={topic.url} target="_blank" rel="noreferrer">
              Open link
            </a>
          )}
        </div>
        <button
          className="link min-h-11 justify-self-start"
          disabled={busy || planned}
          onClick={() =>
            run(
              save(
                supabase.from("tasks").insert({
                  topic_id: topic.id,
                  area: topic.area,
                  title: topic.title,
                  minutes: 45,
                  due_date: today,
                }),
                { text: "Added to today." }
              )
            )
          }
        >
          {planned ? "Already on your list" : "Add to today"}
        </button>
      </div>
      <form onSubmit={submit} className="grid gap-4">
        <label className="font-semibold">
          Key idea, in your own words
          <textarea
            className="field mt-1 font-normal"
            rows={3}
            value={keyIdea}
            onChange={(e) => setKeyIdea(e.target.value)}
          />
        </label>
        <label className="font-semibold">
          Title
          <input
            className="field mt-1 font-normal"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            pattern=".*\S.*"
            title="Type a few words"
            required
          />
        </label>
        <label className="font-semibold">
          Link
          <input
            className="field mt-1 font-normal"
            type="url"
            pattern="https?://.*"
            title="A web address starting with http:// or https://"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </label>
        {topic.area === "dsa" && (
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              className="size-5"
              checked={forGate}
              onChange={(e) => setForGate(e.target.checked)}
            />
            Counts for GATE too
          </label>
        )}
        <div className="flex gap-3">
          <button className="btn btn-main flex-1" disabled={busy}>
            Save changes
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={busy}
            onClick={() =>
              run(
                save(supabase.from("topics").delete().eq("id", topic.id), {
                  text: "Topic deleted.",
                  undo: () => save(supabase.from("topics").insert(topic)),
                })
              )
            }
          >
            Delete
          </button>
        </div>
      </form>
    </Dialog>
  );
}
