import type { Area } from "./areas";
import { upcomingExams } from "./pickNext";
import type { PlannedEvent, Routine, Task, Topic } from "./types";

// Decides which tasks Nudgie adds for a day, from your weekly plan.
//
// - Topics come in sheet order, skipping anything already started.
// - What you didn't finish carries over, but only up to the day's number.
//   The rest goes back in the queue, so missed work never piles up.
// - In the week before a college exam, each exam gets daily preparation and
//   other topics drop to one a day.

export const MAX_MUST_DOS = 3;
const EXAM_PREP_MINUTES = 60;

export type NewTask = {
  topic_id: string | null;
  area: Area;
  title: string;
  minutes: number;
  energy: number;
  must_do: boolean;
};

export type DayPlan = { add: NewTask[]; carry: string[]; drop: string[] };

export function planDay({
  today,
  now = new Date(),
  routines,
  topics,
  tasks,
  events,
}: {
  today: string;
  now?: Date;
  routines: Routine[];
  topics: Topic[];
  tasks: Task[]; // everything open, plus what was finished today
  events: PlannedEvent[];
}): DayPlan {
  const weekday = new Date(`${today}T00:00`).getDay();
  const exams = upcomingExams(events, now);
  const planned = tasks.filter((t) => t.auto);
  const open = planned.filter((t) => !t.completed_at);
  const done = planned.filter((t) => t.completed_at);
  const openTopicIds = new Set(
    tasks.filter((t) => !t.completed_at).map((t) => t.topic_id)
  );

  const add: NewTask[] = [];
  const keep = new Set<string>();
  const addPlain = (task: Omit<NewTask, "topic_id" | "must_do">, mustDo = true) => {
    const finished = done.some((t) => t.title === task.title && t.area === task.area);
    if (!finished) add.push({ ...task, topic_id: null, must_do: mustDo });
  };

  for (const exam of exams) {
    addPlain({
      area: "college",
      title: `Prepare for ${exam.title}`,
      minutes: EXAM_PREP_MINUTES,
      energy: 2,
    });
  }

  const inOrder = [...routines].sort((a, b) => a.position - b.position);
  for (const routine of inOrder) {
    const { area, title, minutes, energy } = routine;
    let count = routine.per_day[weekday];
    if (count === 0) continue;

    if (!routine.from_topics) {
      addPlain({ area, title, minutes, energy });
      continue;
    }

    if (exams.length > 0 && area !== "college") count = 1;
    const mine = (t: Task) => t.area === area && t.topic_id !== null;
    let left = count - done.filter(mine).length;
    const place = (t: Task) =>
      topics.find((topic) => topic.id === t.topic_id)?.position ?? 0;
    for (const task of open.filter(mine).sort((a, b) => place(a) - place(b))) {
      if (left <= 0 || keep.has(task.id)) continue;
      keep.add(task.id);
      left--;
    }
    const next = topics
      .filter((t) => t.area === area && t.status === "not_started")
      .filter((t) => !openTopicIds.has(t.id))
      .sort((a, b) => a.position - b.position)
      .slice(0, Math.max(0, left));
    next.forEach((topic, i) => {
      openTopicIds.add(topic.id);
      add.push({
        topic_id: topic.id,
        area,
        title: topic.title,
        minutes,
        energy,
        must_do: i === 0 && keep.size === 0, // the first one matters most
      });
    });
    // No topic list yet, or all of it is started: plan the time anyway.
    if (next.length === 0 && left === count) addPlain({ area, title, minutes, energy });
  }

  const drop = open.filter((t) => !keep.has(t.id)).map((t) => t.id);
  let mustDos = tasks.filter(
    (t) => t.must_do && !t.completed_at && !drop.includes(t.id)
  ).length;
  for (const task of add) {
    task.must_do = task.must_do && mustDos < MAX_MUST_DOS;
    if (task.must_do) mustDos++;
  }
  return { add, carry: [...keep], drop };
}

// When the not-started topics in an area run out at the planned pace.
export function finishDate(
  area: Area,
  routines: Routine[],
  topics: Topic[],
  today: string
): Date | null {
  const perWeek = routines
    .filter((r) => r.from_topics && r.area === area)
    .reduce((sum, r) => sum + r.per_day.reduce((a, b) => a + b, 0), 0);
  const left = topics.filter(
    (t) => t.area === area && t.status === "not_started"
  ).length;
  if (perWeek === 0 || left === 0) return null;
  const date = new Date(`${today}T00:00`);
  date.setDate(date.getDate() + Math.ceil((left / perWeek) * 7));
  return date;
}
