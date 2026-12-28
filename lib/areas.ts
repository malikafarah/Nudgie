export const AREAS = {
  dsa: { label: "DSA", color: "#29a9e0" },
  gate: { label: "GATE", color: "#e8509b" },
  system_design: { label: "System design", color: "#8a63e8" },
  college: { label: "College", color: "#35b36b" },
  workout: { label: "Workout", color: "#f78a2c" },
  people: { label: "People", color: "#ffc02e" },
} as const;

export type Area = keyof typeof AREAS;
export const AREA_KEYS = Object.keys(AREAS) as Area[];

// The two answers when you finish a topic. Concepts are explained, not solved.
export const resultLabels = (area: Area) =>
  area === "system_design"
    ? { alone: "Could explain it", hint: "Had to look it up" }
    : { alone: "Solved alone", hint: "Needed a hint" };

// The areas that have a syllabus to track.
export const TOPIC_AREAS = ["dsa", "gate", "system_design", "college"] as const;
export type TopicArea = (typeof TOPIC_AREAS)[number];
