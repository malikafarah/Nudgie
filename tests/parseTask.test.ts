import { expect, test } from "vitest";
import { parseTask, parseTasks } from "../lib/parseTask";

const now = new Date(2026, 11, 28, 15); // Monday 28 December 2026
const parse = (text: string) => parseTask(text, now);

test("sorts a task by its words", () => {
  expect(parse("leg day tomorrow 30 min")).toEqual({
    title: "Leg day", area: "workout", minutes: 30, energy: 3,
    due_date: "2026-12-29", must_do: false,
  });
});

test.each([
  ["DBMS assignment by friday 2h", "DBMS assignment", "college", 120, "2027-01-01"],
  ["call Priya tonight", "Call Priya", "people", 30, "2026-12-28"],
  ["GATE pyqs on 5 jan 1.5 hours", "GATE pyqs", "gate", 90, "2027-01-05"],
  ["leetcode contest on Sunday 1h 30m", "Leetcode contest", "dsa", 90, "2027-01-03"],
  ["system design notes in 3 days", "System design notes", "system_design", 45, "2026-12-31"],
  ["lab record submission due by Jan 12th", "Lab record submission", "college", 45, "2027-01-12"],
  ["gym on monday", "Gym", "workout", 45, "2027-01-04"],
])("%s", (text, title, area, minutes, due_date) => {
  expect(parse(text)).toMatchObject({ title, area, minutes, due_date });
});

test("leaves the area open when nothing gives it away", () => {
  expect(parse("buy socks")).toMatchObject({ title: "Buy socks", area: null, due_date: null });
});

test("does not mistake ordinary words for dates or times", () => {
  expect(parse("Read the Sunrise chapter").title).toBe("Read the Sunrise chapter");
  expect(parse("Watch 12 Monkeys").title).toBe("Watch 12 Monkeys");
  expect(parse("Marketing report").due_date).toBeNull();
  expect(parse("I may 2 things")).toBeTruthy();
});

test("marks must-dos", () => {
  expect(parse("pay hostel fees!")).toMatchObject({ title: "Pay hostel fees", must_do: true });
  expect(parse("urgent: email the professor").must_do).toBe(true);
});

test("reads a pasted list, one task per line", () => {
  expect(parseTasks("- gym\n\n2. call mom\n", now).map((t) => t.title)).toEqual([
    "Gym", "Call mom",
  ]);
});
