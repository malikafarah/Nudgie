import type { Area, TopicArea } from "./areas";

// These match the tables in the supabase folder.

export type Topic = {
  id: string;
  area: TopicArea;
  section: string;
  title: string;
  url: string | null;
  position: number;
  key_idea: string | null;
  counts_for_gate: boolean;
  status: "not_started" | "hint" | "alone";
  stage: number;
  next_revision: string | null; // YYYY-MM-DD
  revise: boolean; // false for study sessions that never come back
};

export type Task = {
  id: string;
  topic_id: string | null;
  area: Area;
  title: string;
  minutes: number;
  energy: number; // 1 low, 2 medium, 3 high
  must_do: boolean;
  due_date: string | null; // YYYY-MM-DD
  completed_at: string | null;
  auto: boolean; // added by the weekly plan
};

export type PlannedEvent = {
  id: string;
  area: Area;
  title: string;
  starts_at: string;
  ends_at: string;
  is_exam: boolean;
};

export type Routine = {
  id: string;
  area: Area;
  title: string;
  from_topics: boolean;
  only_sections: string | null; // take only sections that start with this
  per_day: number[]; // 7 numbers, Sunday first
  minutes: number;
  energy: number;
  position: number;
};
