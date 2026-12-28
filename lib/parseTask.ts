import type { Area } from "./areas";
import { toLocalDate } from "./dates";

// Turns "leg day tomorrow 45 min" into a sorted task: Workout, 45 minutes, due
// tomorrow. Words it understands are taken out of the title.

export type ParsedTask = {
  title: string;
  area: Area | null; // null when nothing gave it away
  minutes: number;
  energy: number;
  due_date: string | null;
  must_do: boolean;
};

// Checked in this order, so "GATE mock with friends" is GATE.
const AREA_WORDS: [Area, RegExp][] = [
  ["gate", /\b(gate|pyqs?|mock)\b/i],
  ["system_design", /\b(system design|lld|hld)\b/i],
  ["workout", /\b(workout|gym|leg day|push day|pull day|cardio|run|jog|yoga|stretch(ing)?|squats?|walk|swim)\b/i],
  ["college", /\b(college|assignment|lab|exam|quiz|viva|record|submission|submit|class|lecture|semester|cat ?[12]|fat|professor|attendance)\b/i],
  ["dsa", /\b(dsa|a2z|striver|leetcode|codeforces|contest|arrays?|linked lists?|graphs?|trees?|dp|recursion|binary search)\b/i],
  ["people", /\b(call|meet|dinner|lunch|breakfast|coffee|movie|party|birthday|hang ?out|friends?|boyfriend|mom|mum|dad|family|date night)\b/i],
];

const DEFAULTS: Record<Area, { minutes: number; energy: number }> = {
  dsa: { minutes: 45, energy: 3 },
  gate: { minutes: 45, energy: 2 },
  system_design: { minutes: 45, energy: 2 },
  college: { minutes: 45, energy: 2 },
  workout: { minutes: 45, energy: 3 },
  people: { minutes: 30, energy: 1 },
};

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const MONTHS = [
  "jan", "feb", "mar", "apr", "may", "jun",
  "jul", "aug", "sep", "oct", "nov", "dec",
];
const MONTH = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*";
const DUE = "(?:\\b(?:by|on|due|before|this)\\s+)*"; // "due by" before a date

export function parseTask(text: string, now = new Date()): ParsedTask {
  let rest = ` ${text} `;
  // Removes the first match from the title and returns it.
  const take = (pattern: string) => {
    const match = rest.match(new RegExp(pattern, "i"));
    if (match) rest = rest.replace(match[0], " ");
    return match;
  };

  const area = AREA_WORDS.find(([, words]) => words.test(text))?.[0] ?? null;

  let minutes: number | null = null;
  const hours = take("\\b(?:for\\s+)?(\\d+(?:\\.\\d+)?)\\s*(?:h|hrs?|hours?)(?:\\s*(\\d+)\\s*(?:m|mins?|minutes?)?)?\\b");
  if (hours) minutes = Math.round(Number(hours[1]) * 60) + Number(hours[2] ?? 0);
  else {
    const mins = take("\\b(?:for\\s+)?(\\d+)\\s*(?:m|mins?|minutes?)\\b");
    if (mins) minutes = Number(mins[1]);
  }

  const inDays = (days: number) => {
    const date = new Date(now);
    date.setDate(date.getDate() + days);
    return toLocalDate(date);
  };
  const onDate = (day: string, month: string) => {
    const date = new Date(now.getFullYear(), MONTHS.indexOf(month.toLowerCase()), Number(day));
    // A date that has passed means next year.
    if (toLocalDate(date) < toLocalDate(now)) date.setFullYear(date.getFullYear() + 1);
    return toLocalDate(date);
  };

  let due_date: string | null = null;
  let match: RegExpMatchArray | null;
  if (take(`${DUE}\\bday after tomorrow\\b`)) due_date = inDays(2);
  else if (take(`${DUE}\\b(?:tomorrow|tmrw|tmr)\\b`)) due_date = inDays(1);
  else if (take(`${DUE}\\b(?:today|tonight)\\b`)) due_date = inDays(0);
  else if (take(`${DUE}\\bnext week\\b`)) due_date = inDays(7);
  else if ((match = take("\\bin (\\d+) days?\\b"))) due_date = inDays(Number(match[1]));
  else if ((match = take(`${DUE}\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH}\\b`))) {
    due_date = onDate(match[1], match[2]);
  } else if ((match = take(`${DUE}\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`))) {
    due_date = onDate(match[2], match[1]);
  } else if (
    (match = take(
      `${DUE}(?:\\bnext\\s+)?\\b(sun|mon|tue|wed|thu|fri|sat)(?:day|s|sday|nesday|r|rs|rsday|urday)?\\b`
    ))
  ) {
    const ahead = (DAYS.indexOf(match[1].toLowerCase()) - now.getDay() + 7) % 7;
    due_date = inDays(ahead || 7); // "Monday" said on a Monday is next Monday
  }

  const must_do = Boolean(take("\\b(?:must[- ]do|urgent|important)\\b:?") ?? take("!+"));

  const title = rest.replace(/\s+/g, " ").replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, "");
  const defaults = area ? DEFAULTS[area] : { minutes: 30, energy: 2 };
  return {
    title: title ? title[0].toUpperCase() + title.slice(1) : text.trim(),
    area,
    minutes: Math.min(600, Math.max(1, minutes ?? defaults.minutes)),
    energy: defaults.energy,
    due_date,
    must_do,
  };
}

// One task per line. Bullets and numbering from a pasted list are ignored.
export function parseTasks(text: string, now = new Date()) {
  return text
    .split("\n")
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim())
    .filter(Boolean)
    .map((line) => parseTask(line, now));
}
