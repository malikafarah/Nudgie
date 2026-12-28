import { expect, test } from "vitest";
import {
  buildCandidates,
  explain,
  hasExamWithin7Days,
  rankTasks,
  type Candidate,
} from "../lib/pickNext";
import type { PlannedEvent, Task, Topic } from "../lib/types";

const today = "2027-01-30";
const base: Candidate = {
  id: "a", kind: "task", topicId: null, title: "A", area: "dsa",
  minutes: 30, energy: 2, must_do: false, due_date: null,
};
const ctx = { freeMinutes: 60, energy: 2, examWithin7Days: false, today };

test("never suggests something longer than the free time", () => {
  expect(rankTasks([{ ...base, minutes: 90 }], ctx)).toEqual([]);
});

test("a task due today beats one due next week", () => {
  const later = { ...base, id: "later", due_date: "2027-02-06" };
  const now = { ...base, id: "now", due_date: today };
  expect(rankTasks([later, now], ctx)[0].id).toBe("now");
});

test("college work wins in exam week, even over an urgent must-do", () => {
  const urgent = { ...base, must_do: true, due_date: today };
  const college = { ...base, id: "b", area: "college" as const };
  const examWeek = { ...ctx, examWithin7Days: true };
  expect(rankTasks([urgent, college], examWeek)[0].id).toBe("b");
  expect(explain(college, examWeek)).toContain("exam");
});

test("low energy prefers an easier task", () => {
  const hard = { ...base, id: "hard", energy: 3 };
  const easy = { ...base, id: "easy", energy: 1 };
  expect(rankTasks([hard, easy], { ...ctx, energy: 1 })[0].id).toBe("easy");
});

const topic: Topic = {
  id: "t1", area: "dsa", section: "Arrays", title: "Two Sum", url: null,
  position: 0, key_idea: null, counts_for_gate: false, status: "alone",
  stage: 1, next_revision: today, revise: true,
};
const task: Task = {
  id: "k1", topic_id: "t1", area: "dsa", title: "Two Sum", minutes: 30,
  energy: 2, must_do: false, due_date: null, completed_at: null, auto: false,
};

test("revision that is due becomes a candidate, but future revision does not", () => {
  const future = { ...topic, id: "t2", next_revision: "2027-01-31" };
  expect(buildCandidates([], [topic, future], today).map((c) => c.title))
    .toEqual(["Revise: Two Sum"]);
});

test("a topic that already has an open task is not suggested twice", () => {
  expect(buildCandidates([task], [topic], today)).toHaveLength(1);
});

test("only a college exam in the next 7 days counts as exam week", () => {
  const now = new Date(2027, 0, 30, 12);
  const exam = (day: number, change = {}): PlannedEvent => ({
    id: "e", area: "college", title: "DBMS", is_exam: true,
    starts_at: new Date(2027, 0, day, 9).toISOString(),
    ends_at: new Date(2027, 0, day, 12).toISOString(),
    ...change,
  });
  expect(hasExamWithin7Days([exam(37)], now)).toBe(true);
  expect(hasExamWithin7Days([exam(38)], now)).toBe(false);
  expect(hasExamWithin7Days([exam(29)], now)).toBe(false);
  expect(hasExamWithin7Days([exam(33, { is_exam: false })], now)).toBe(false);
});
