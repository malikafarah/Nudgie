import { expect, test } from "vitest";
import { scheduleRevision } from "../lib/revision";

const jan30 = new Date(2027, 0, 30);

test("a hint brings the topic back in 2 days and restarts the cycle", () => {
  expect(scheduleRevision(2, "hint", jan30)).toEqual({
    stage: 0,
    next_revision: "2027-02-01",
  });
});

test("solving alone waits 3, then 7, then 21 days, then stops", () => {
  const dates = [0, 1, 2, 3].map(
    (stage) => scheduleRevision(stage, "alone", jan30).next_revision
  );
  expect(dates).toEqual(["2027-02-02", "2027-02-06", "2027-02-20", null]);
});

test("late at night still counts as the same day", () => {
  const night = new Date(2027, 0, 30, 23, 59);
  expect(scheduleRevision(0, "alone", night).next_revision).toBe("2027-02-02");
});
