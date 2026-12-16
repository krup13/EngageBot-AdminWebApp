// The time of every droid scan in a lesson, for the Reports page and the printed report.
//
// The droid scans the class every SCAN_INTERVAL_SEC seconds. Newer reports carry the exact
// time of each scan (`at`); older ones only have seconds since the lesson started (`t`), so
// their times are worked out from the lesson's start time, which is stored to the minute.

import type { SessionReport, StudentEngagement, TimelinePoint } from "@/lib/types";

export const SCAN_INTERVAL_SEC = 5;
const TIME_ZONE = "Asia/Kuala_Lumpur";
const MYT_OFFSET = "+08:00";
const LOW_BELOW = 35; // same "low" threshold the droid uses

export interface ScanRow {
  at: Date;
  faces: number;     // students the droid saw in this scan
  avgScore: number;  // class focus 0–100
  low: number;       // students below the low threshold
  noise?: number;
}

export function lessonStart(s: SessionReport): Date | null {
  const d = s.startedAt
    ? new Date(s.startedAt)
    : new Date(`${s.date}T${(s.startTime || "").padStart(5, "0")}:00${MYT_OFFSET}`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function pointTime(p: TimelinePoint, start: Date | null): Date | null {
  if (p.at) {
    const d = new Date(p.at);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return start && Number.isFinite(p.t) ? new Date(start.getTime() + p.t * 1000) : null;
}

// True when every scan time comes from the droid rather than being worked out from the start.
export function hasExactTimes(s: SessionReport): boolean {
  if (s.scans?.length) return true;
  const points = s.studentEngagements.flatMap((e) => e.timeline ?? []);
  return points.length > 0 && points.every((p) => !!p.at);
}

export function clock(d: Date, seconds = true): string {
  return d.toLocaleTimeString("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    ...(seconds ? { second: "2-digit" } : {}),
    hour12: false,
  });
}

// Every scan in the lesson, oldest first. Uses the class-level scans when the droid sent
// them; otherwise groups the students' timeline points into 5-second scans.
export function scanLog(s: SessionReport): ScanRow[] {
  if (s.scans?.length) {
    return s.scans
      .map((x) => ({ at: new Date(x.at), faces: x.facesDetected, avgScore: Math.round(x.avgScore), low: NaN, noise: x.noise }))
      .filter((r) => !Number.isNaN(r.at.getTime()))
      .sort((a, b) => a.at.getTime() - b.at.getTime());
  }

  const start = lessonStart(s);
  const buckets = new Map<number, { first: number; scores: number[] }>();
  for (const e of s.studentEngagements) {
    for (const p of e.timeline ?? []) {
      const at = pointTime(p, start);
      if (!at) continue;
      const ms = at.getTime();
      const key = Math.floor(ms / (SCAN_INTERVAL_SEC * 1000));
      const b = buckets.get(key) ?? { first: ms, scores: [] };
      b.first = Math.min(b.first, ms);
      b.scores.push(p.score);
      buckets.set(key, b);
    }
  }
  return [...buckets.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([, b]) => ({
      at: new Date(b.first),
      faces: b.scores.length,
      avgScore: Math.round(b.scores.reduce((x, y) => x + y, 0) / b.scores.length),
      low: b.scores.filter((v) => v < LOW_BELOW).length,
    }));
}

// When the droid first and last saw a student in the lesson, e.g. "10:30:05–11:29:55".
export function seenRange(e: StudentEngagement, s: SessionReport): string {
  const start = lessonStart(s);
  const times = (e.timeline ?? []).map((p) => pointTime(p, start)).filter((d): d is Date => !!d);
  if (!times.length) return "—";
  const ms = times.map((d) => d.getTime());
  return `${clock(new Date(Math.min(...ms)))}–${clock(new Date(Math.max(...ms)))}`;
}
