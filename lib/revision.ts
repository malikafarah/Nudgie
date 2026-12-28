import { toLocalDate } from "./dates";

const GAPS = [3, 7, 21]; // days between reviews
const GAP_AFTER_HINT = 2;

export type Result = "hint" | "alone";

// Works out when a topic should come back.
// Needing a hint restarts the cycle. Solving it alone moves to the next gap.
export function scheduleRevision(
  stage: number,
  result: Result,
  today = new Date()
): { stage: number; next_revision: string | null } {
  const days = result === "hint" ? GAP_AFTER_HINT : GAPS[stage];
  if (days === undefined) return { stage, next_revision: null }; // finished
  const next = new Date(today);
  next.setDate(next.getDate() + days);
  return {
    stage: result === "hint" ? 0 : stage + 1,
    next_revision: toLocalDate(next),
  };
}
