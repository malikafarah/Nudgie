import { expect, test } from "vitest";
import { parseTopics } from "../lib/importTopics";

test("reads a CSV with quoted commas", () => {
  const { topics, error } = parseTopics(
    'section,title,url\r\nArrays,"Sort 0s, 1s and 2s",https://example.com/a\r\n'
  );
  expect(error).toBeNull();
  expect(topics).toEqual([
    {
      section: "Arrays",
      title: "Sort 0s, 1s and 2s",
      url: "https://example.com/a",
      counts_for_gate: false,
      revise: true,
    },
  ]);
});

test("reads cells pasted from a spreadsheet and fills merged sections", () => {
  const { topics } = parseTopics("Title\tSection\nTwo Sum\tArrays\nLeaders\t\n");
  expect(topics.map((t) => t.section)).toEqual(["Arrays", "Arrays"]);
});

test("drops links that are not web addresses", () => {
  const { topics } = parseTopics("section,title,url\nArrays,A,javascript:alert(1)");
  expect(topics[0].url).toBeNull();
});

test("explains a missing header", () => {
  expect(parseTopics("Arrays,Two Sum").error).toContain("first row");
});

test("reads the optional gate and revise columns", () => {
  const { topics } = parseTopics("section,title,gate,revise\nArrays,A,yes,no\nTries,B,,");
  expect(topics.map((t) => t.counts_for_gate)).toEqual([true, false]);
  expect(topics.map((t) => t.revise)).toEqual([false, true]);
});
