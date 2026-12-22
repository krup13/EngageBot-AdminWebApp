// What the droid saw each student doing (stateDistribution on a report).
import type { StudentEngagement } from "@/lib/types";

type Dist = Record<string, number>;

export const STATE_LABELS: Record<string, string> = {
  focused: "Focused", engaged: "Hand raised", distracted: "Distracted", spacing_out: "Spacing out",
  sleepy: "Sleepy", anxious: "Possible anxiety cues", other: "Other",
};

export const STATES_NOTE =
  "States are the droid's estimates from posture, head direction and movement, and can be wrong. Possible anxiety cues are shown only as a class total, never for a named student, and are not a diagnosis.";

// With fewer students than this, a class total could point to one student.
const MIN_STUDENTS_FOR_CUES = 5;

// Average several percentage distributions key by key.
export function mergeDists(dists: (Dist | undefined)[]): Dist | undefined {
  const present = dists.filter((d): d is Dist => !!d && Object.keys(d).length > 0);
  if (!present.length) return undefined;
  const keys = new Set(present.flatMap((d) => Object.keys(d)));
  return Object.fromEntries(
    [...keys].map((k) => [k, Math.round(present.reduce((sum, d) => sum + (d[k] ?? 0), 0) / present.length)]),
  );
}

// One student's main state, or null for reports without states. Anxiety cues are never
// named here: "Mixed" also covers students with no state for half the time, so it doesn't give them away.
export function mainState(dist?: Dist): string | null {
  const top = Object.entries(dist ?? {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])[0];
  if (!top) return null;
  return top[0] === "anxious" || top[1] < 50 ? "Mixed" : `${STATE_LABELS[top[0]] ?? top[0]} ${top[1]}% of the time`;
}

// Average share of time in each state across students.
export function classStates(students: StudentEngagement[]): Dist | undefined {
  const seen = students.filter((s) => s.stateDistribution && Object.keys(s.stateDistribution).length > 0);
  const merged = mergeDists(seen.map((s) => s.stateDistribution));
  if (!merged || !merged.anxious) return merged;
  if (new Set(seen.map((s) => s.studentId || s.studentName)).size >= MIN_STUDENTS_FOR_CUES) return merged;
  const { anxious, ...rest } = merged;
  return { ...rest, other: anxious };
}

export const describeStates = (dist: Dist) =>
  Object.entries(dist).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${STATE_LABELS[k] ?? k} ${v}%`).join(" · ");
