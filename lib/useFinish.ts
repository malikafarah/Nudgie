"use client";
import { useData } from "@/components/DataProvider";
import { daysBetween } from "./dates";
import { scheduleRevision, type Result } from "./revision";
import { supabase } from "./supabase";
import type { Topic } from "./types";

// Marks a task as done, a topic as solved, or both at once, with an undo.
export function useFinish() {
  const { today, save } = useData();

  const finish = ({
    taskId,
    topic,
    result,
  }: {
    taskId?: string;
    topic?: Topic;
    result?: Result;
  }) => {
    const write = async (
      completed_at: string | null,
      topicValues: Partial<Topic> | null
    ) => {
      if (taskId) {
        const { error } = await supabase
          .from("tasks")
          .update({ completed_at })
          .eq("id", taskId);
        if (error) return { error };
      }
      if (topic && topicValues) {
        return supabase.from("topics").update(topicValues).eq("id", topic.id);
      }
      return { error: null };
    };

    // Study sessions are simply done. Everything else gets a revision date.
    const next = !topic
      ? null
      : !topic.revise
        ? { status: "alone" as const, stage: topic.stage, next_revision: null }
        : result
          ? { status: result, ...scheduleRevision(topic.stage, result) }
          : null;
    const before =
      topic && next
        ? {
            status: topic.status,
            stage: topic.stage,
            next_revision: topic.next_revision,
          }
        : null;

    let text = "Done.";
    if (next?.next_revision) {
      text = `Done. It comes back in ${daysBetween(today, next.next_revision)} days.`;
    } else if (next && topic?.revise) text = "Done. No more revision needed for this one.";

    return save(write(new Date().toISOString(), next), {
      text,
      undo: () => save(write(null, before)),
    });
  };

  return { finish };
}
