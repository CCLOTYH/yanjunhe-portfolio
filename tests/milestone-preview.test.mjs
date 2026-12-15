import { test } from "node:test";
import assert from "node:assert/strict";
import { summarizeMilestones } from "../lib/milestone-preview.ts";

test("counts each active milestone exactly once across Pacific deadline boundaries", () => {
  const records = ["2026-03-06", "2026-03-07", "2026-03-10", "2026-03-11", "2026-03-12", "2026-03-13", "", "2026-02-30"]
    .map((dueDate, i) => ({ dueDate, status: "Planned", priority: i === 0 ? "Critical" : "High" }));
  records.push({ dueDate: "2026-03-06", status: "Done", priority: "Low" });
  const result = summarizeMilestones(records, new Date("2026-03-08T07:59:59Z"));
  assert.deepEqual(result.deadlines, [1, 2, 2, 1, 2]);
  assert.deepEqual(result.priorities, { High: 7, Medium: 0, Low: 0, Critical: 1 });
  assert.equal(result.deadlines.reduce((a, b) => a + b), result.total);
});

test("uses the Pacific date at midnight rather than UTC date or elapsed hours", () => {
  const record = { dueDate: "2026-12-14", status: "Blocked", priority: "Medium" };
  assert.deepEqual(summarizeMilestones([record], new Date("2026-12-15T07:59:59Z")).deadlines, [0, 1, 0, 0, 0]);
  assert.deepEqual(summarizeMilestones([record], new Date("2026-12-15T08:00:00Z")).deadlines, [1, 0, 0, 0, 0]);
});
