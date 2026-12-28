import type { Area } from "./areas";
import { daysBetween } from "./dates";
import type { PlannedEvent, Task, Topic } from "./types";

// One thing Nudgie could suggest: an open task, or a topic due for revision.
export type Candidate = {
  id: string;
  kind: "task" | "revision";
  topicId: string | null;
  title: string;
  area: Area;
  minutes: number;
  energy: number; // 1 low, 2 medium, 3 high
  must_do: boolean;
  due_date: string | null;
};

export type Context = {
  freeMinutes: number;
  energy: number;
  examWithin7Days: boolean;
  today: string; // YYYY-MM-DD
};

// Recalling a problem or a concept is quicker than revising a chapter.
const revisionMinutes = (area: Area) =>
  area === "dsa" || area === "system_design" ? 10 : 20;

export function buildCandidates(
  tasks: Task[],
  topics: Topic[],
  today: string
): Candidate[] {
  const open = tasks.filter((t) => !t.completed_at);
  const alreadyPlanned = new Set(open.map((t) => t.topic_id));
  return [
    ...open.map((t) => ({
      id: t.id,
      kind: "task" as const,
      topicId: t.topic_id,
      title: t.title,
      area: t.area,
      minutes: t.minutes,
      energy: t.energy,
      must_do: t.must_do,
      due_date: t.due_date,
    })),
    ...topics
      .filter((t) => t.next_revision !== null && t.next_revision <= today)
      .filter((t) => !alreadyPlanned.has(t.id))
      .map((t) => ({
        id: t.id,
        kind: "revision" as const,
        topicId: t.id,
        title: `Revise: ${t.title}`,
        area: t.area,
        minutes: revisionMinutes(t.area),
        energy: 2,
        must_do: false,
        due_date: t.next_revision,
      })),
  ];
}

// College exams from now until the end of the 7th day, soonest first.
export function upcomingExams(events: PlannedEvent[], now = new Date()) {
  const limit = new Date(now);
  limit.setDate(limit.getDate() + 7);
  limit.setHours(23, 59, 59, 999);
  return events
    .filter(
      (e) =>
        e.is_exam &&
        e.area === "college" &&
        new Date(e.ends_at) > now &&
        new Date(e.starts_at) <= limit
    )
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
}

export function hasExamWithin7Days(events: PlannedEvent[], now = new Date()) {
  return upcomingExams(events, now).length > 0;
}

function score(c: Candidate, ctx: Context) {
  const daysLeft = c.due_date ? daysBetween(ctx.today, c.due_date) : 14;
  const urgency = Math.min(14, Math.max(0, 14 - daysLeft)) * 2; // 0 to 28
  return (
    urgency +
    (c.must_do ? 15 : 0) +
    (ctx.examWithin7Days && c.area === "college" ? 50 : 0) -
    Math.abs(c.energy - ctx.energy) * 5
  );
}

// Best first. Swap simply shows the next item in the list.
export function rankTasks(candidates: Candidate[], ctx: Context) {
  return candidates
    .filter((c) => c.minutes <= ctx.freeMinutes)
    .sort((a, b) => score(b, ctx) - score(a, ctx));
}

// The main reason a candidate scored well, in words.
export function explain(c: Candidate, ctx: Context) {
  if (ctx.examWithin7Days && c.area === "college") {
    return "You have an exam within a week, so college comes first.";
  }
  const daysLeft = c.due_date ? daysBetween(ctx.today, c.due_date) : null;
  if (daysLeft !== null && daysLeft < 0) {
    return c.kind === "revision"
      ? "This revision is overdue. A quick look now saves relearning it."
      : "This is overdue. Get it off your list.";
  }
  if (c.must_do) return "It's one of your must-dos.";
  if (daysLeft === 0) {
    return c.kind === "revision"
      ? "It's due for revision today."
      : "It's due today.";
  }
  if (c.energy === ctx.energy) return "It fits your time and your energy.";
  return "It fits the time you have.";
}
