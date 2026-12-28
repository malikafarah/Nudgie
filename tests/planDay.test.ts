import { expect, test } from "vitest";
import { finishDate, planDay } from "../lib/planDay";
import type { PlannedEvent, Routine, Task, Topic } from "../lib/types";

const today = "2027-01-05"; // a Tuesday
const now = new Date(2027, 0, 5, 8);

const topics: Topic[] = [3, 1, 2, 0, 4, 5].map((position) => ({
  id: `t${position}`, area: "dsa", section: "Arrays", title: `Problem ${position}`,
  url: null, position, key_idea: null, counts_for_gate: false,
  status: "not_started", stage: 0, next_revision: null, revise: true,
}));
const dsa: Routine = {
  id: "r1", area: "dsa", title: "DSA practice", from_topics: true, only_sections: null,
  per_day: [5, 5, 2, 2, 2, 2, 2], minutes: 45, energy: 3, position: 0,
};
const gym: Routine = {
  ...dsa, id: "r2", area: "workout", title: "Workout", from_topics: false,
  per_day: [0, 1, 1, 0, 0, 0, 0],
};
const task = (change: Partial<Task>): Task => ({
  id: "k", topic_id: null, area: "dsa", title: "x", minutes: 45, energy: 3,
  must_do: false, due_date: "2027-01-04", completed_at: null, auto: true, ...change,
});
const exam: PlannedEvent = {
  id: "e", area: "college", title: "DBMS", is_exam: true,
  starts_at: new Date(2027, 0, 8, 10).toISOString(),
  ends_at: new Date(2027, 0, 8, 13).toISOString(),
};
const base = { today, now, routines: [dsa, gym], topics, tasks: [], events: [] };
const titles = (plan: ReturnType<typeof planDay>) => plan.add.map((t) => t.title);

test("plans the day's number of topics, in sheet order", () => {
  expect(titles(planDay(base))).toEqual(["Problem 0", "Problem 1", "Workout"]);
});

test("a rest day adds nothing", () => {
  const plan = planDay({ ...base, today: "2027-01-06", routines: [gym] });
  expect(plan.add).toEqual([]);
});

test("unfinished topics carry over instead of piling up", () => {
  const plan = planDay({
    ...base,
    routines: [dsa],
    tasks: ["t2", "t0", "t1"].map((id) => task({ id: `k-${id}`, topic_id: id })),
  });
  expect(plan).toEqual({ add: [], carry: ["k-t0", "k-t1"], drop: ["k-t2"] });
});

test("yesterday's missed workout is replaced, not doubled", () => {
  const missed = task({ id: "old", area: "workout", title: "Workout" });
  const plan = planDay({ ...base, routines: [gym], tasks: [missed] });
  expect(plan.drop).toEqual(["old"]);
  expect(titles(plan)).toEqual(["Workout"]);
});

test("planning again does not repeat what was finished today", () => {
  const completed_at = now.toISOString();
  const plan = planDay({
    ...base,
    tasks: [
      task({ id: "a", topic_id: "t0", completed_at }),
      task({ id: "b", area: "workout", title: "Workout", completed_at }),
    ],
    topics: topics.map((t) => (t.id === "t0" ? { ...t, status: "alone" } : t)),
  });
  expect(titles(plan)).toEqual(["Problem 1"]);
});

test("never touches tasks you added yourself", () => {
  const own = task({ id: "own", auto: false, topic_id: "t0" });
  const plan = planDay({ ...base, routines: [dsa], tasks: [own] });
  expect([...plan.drop, ...plan.carry]).toEqual([]);
  expect(titles(plan)).toEqual(["Problem 1", "Problem 2"]);
});

test("exam week adds preparation and cuts other topics to one", () => {
  const plan = planDay({ ...base, events: [exam] });
  expect(titles(plan)).toEqual(["Prepare for DBMS", "Problem 0", "Workout"]);
});

test("at most 3 must-dos, counting your own", () => {
  const own = [1, 2].map((n) => task({ id: `o${n}`, auto: false, must_do: true }));
  const plan = planDay({ ...base, tasks: own });
  expect(plan.add.filter((t) => t.must_do).map((t) => t.title)).toEqual(["Problem 0"]);
});

test("plans the time even when there is no topic list", () => {
  expect(titles(planDay({ ...base, routines: [dsa], topics: [] }))).toEqual([
    "DSA practice",
  ]);
});

test("works out the finish date from the weekly pace", () => {
  const many = Array.from({ length: 40 }, (_, i) => ({ ...topics[0], id: `m${i}` }));
  // 20 a week, so 40 take 14 days
  expect(finishDate("dsa", [dsa], many, today)).toEqual(new Date(2027, 0, 19));
});

test("an item limited to some sections keeps them to itself", () => {
  const list = topics.map((t) =>
    t.position < 2 ? { ...t, section: "Aptitude: Grammar" } : t
  );
  const aptitude = { ...dsa, id: "r3", only_sections: "aptitude", per_day: [0, 0, 1, 0, 0, 0, 0] };
  const plan = planDay({ ...base, topics: list, routines: [dsa, aptitude] });
  expect(titles(plan)).toEqual(["Problem 2", "Problem 3", "Problem 0"]);
});

test("exam week shortens study topics and drops other study items", () => {
  const long = { ...dsa, minutes: 120 };
  const extra = { ...gym, area: "gate" as const, title: "Timed PYQs" };
  const plan = planDay({ ...base, routines: [long, extra, gym], events: [exam] });
  expect(titles(plan)).toEqual(["Prepare for DBMS", "Problem 0", "Workout"]);
  expect(plan.add[1].minutes).toBe(60);
});
