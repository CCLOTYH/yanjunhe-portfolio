import type { Milestone } from "../components/milestone-types";

const pacificDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit",
});
const DAY = 86_400_000;

export const DEADLINE_LABELS = ["Overdue", "Due in 0–3 days", "Due in 4–5 days", "Due after 5 days", "No deadline"] as const;

function calendarDay(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) return null;
  return time / DAY;
}

export function summarizeMilestones(records: readonly Pick<Milestone, "status" | "priority" | "dueDate">[], now: Date) {
  const parts = Object.fromEntries(pacificDate.formatToParts(now).map(({ type, value }) => [type, value]));
  const today = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / DAY;
  const priorities = { High: 0, Medium: 0, Low: 0, Critical: 0 };
  const deadlines = [0, 0, 0, 0, 0];
  let total = 0;
  for (const record of records) {
    if (record.status === "Done") continue;
    total++;
    priorities[record.priority]++;
    const day = calendarDay(record.dueDate);
    const remaining = day === null ? null : day - today;
    const bucket = remaining === null ? 4 : remaining < 0 ? 0 : remaining <= 3 ? 1 : remaining <= 5 ? 2 : 3;
    deadlines[bucket]++;
  }
  return { priorities, deadlines, total };
}
