// Dates are stored as YYYY-MM-DD in the user's own time zone.
// Never use toISOString() for this: it gives the UTC date, which is still
// yesterday in India until 5:30 in the morning.
export function toLocalDate(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function toLocalTime(date: Date) {
  const hours = String(date.getHours()).padStart(2, "0");
  return `${hours}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

export function describeDate(date: string, today: string) {
  const days = daysBetween(today, date);
  if (days < -1) return `${-days} days late`;
  if (days === -1) return "1 day late";
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days < 7) return `In ${days} days`;
  return new Date(`${date}T00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
}
