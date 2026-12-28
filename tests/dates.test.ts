import { expect, test } from "vitest";
import { describeDate, toLocalDate } from "../lib/dates";

test("uses the local date, not the UTC date", () => {
  expect(toLocalDate(new Date(2027, 0, 5, 0, 30))).toBe("2027-01-05");
});

test("describes dates the way people say them", () => {
  const today = "2027-01-30";
  expect(describeDate("2027-01-28", today)).toBe("2 days late");
  expect(describeDate("2027-01-30", today)).toBe("Today");
  expect(describeDate("2027-02-01", today)).toBe("In 2 days");
  expect(describeDate("2027-02-20", today)).toBe("20 Feb");
});
