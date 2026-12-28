import type { Area } from "./areas";
import { upcomingExams } from "./pickNext";
import type { PlannedEvent, Routine, Task, Topic } from "./types";

// Decides which tasks Nudgie adds for a day, from your weekly plan.
//
// - Topics come in sheet order, skipping anything already started.
// - What you didn't finish carries over, but only up to the day's number.
//   The rest goes back in the queue, so missed work never piles up.
// - In the week before a college exam, each exam gets daily preparation and
//   other topics drop to one a day, an hour at most. Other study items wait.

export const MAX_MUST_DOS = 3;
const EXAM_PREP_MINUTES = 60;
const EXAM_WEEK_MINUTES = 60;
const STUDY_AREAS: Area[] = ["dsa", "gate", "system_design"];

export type NewTask = {
  topic_id: string | null;
  area: Area;
  title: string;
  minutes: number;
  energy: number;
  must_do: boolean;
};

// Which topics an item in the plan may take. An item limited to "Aptitude"
// keeps those sections to itself, so the main GATE item skips them.
export function canTake(routine: Routine, topic: Topic, routines: Routine[]) {
  const inside = (r: Routine) =>
    Boolean(r.only_sections) &&
    topic.section.toLowerCase().startsWith(r.only_sections!.toLowerCase());
  if (!routine.from_topics || topic.area !== routine.area) return false;
  if (routine.only_sections) return inside(routine);
  return !routines.some((r) => r.from_topics && r.area === topic.area && inside(r));
}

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
    const { area, title, energy } = routine;
    let { minutes } = routine;
    let count = routine.per_day[weekday];
    if (count === 0) continue;

    const makeRoom = exams.length > 0 && STUDY_AREAS.includes(area);
    if (!routine.from_topics) {
      if (makeRoom) continue;
      addPlain({ area, title, minutes, energy });
      continue;
    }

    if (makeRoom) {
      count = 1;
      minutes = Math.min(minutes, EXAM_WEEK_MINUTES);
    }
    const mine = (t: Task) => {
      const topic = topics.find((other) => other.id === t.topic_id);
      return topic !== undefined && canTake(routine, topic, routines);
    };
    let left = count - done.filter(mine).length;
    const place = (t: Task) =>
      topics.find((topic) => topic.id === t.topic_id)?.position ?? 0;
    for (const task of open.filter(mine).sort((a, b) => place(a) - place(b))) {
      if (left <= 0 || keep.has(task.id)) continue;
      keep.add(task.id);
      left--;
    }
    const next = topics
      .filter((t) => t.status === "not_started" && canTake(routine, t, routines))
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
        must_do: i === 0 && left === count, // the first one matters most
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
  const left = topics.filter((t) => t.area === area && t.status === "not_started");
  let days = 0;
  for (const routine of routines.filter((r) => r.from_topics && r.area === area)) {
    const perWeek = routine.per_day.reduce((a, b) => a + b, 0);
    const count = left.filter((t) => canTake(routine, t, routines)).length;
    if (count > 0 && perWeek > 0) {
      days = Math.max(days, Math.ceil((count / perWeek) * 7));
    }
  }
  if (days === 0) return null;
  const date = new Date(`${today}T00:00`);
  date.setDate(date.getDate() + days);
  return date;
}
