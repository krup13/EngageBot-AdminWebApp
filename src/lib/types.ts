// Core entity types — will map to Firestore collections once Firebase DB is integrated

export interface Subject {
  id: string;
  name: string;
  description?: string;
}

// Maps to the /users/{authUid} document. Keyed by Firebase Auth UID.
export interface AdminUser {
  uid: string;
  email: string;
  displayName: string | null;
  photoURL: string | null;
  role: "super_admin" | "admin" | "teacher";
  teacherId?: string; // set only for teacher accounts, links to /teachers/{id}
  school?: string; // the school this account belongs to
}

export interface Teacher {
  id: string;
  name: string;
  email: string;
  department: string;
  subjects: string[];
  assignedClasses: string[];
  dateAdded: string; // ISO date string
  status: "active" | "pending" | "inactive";
  employeeId: string; // e.g. EB-2024-042
  school?: string; // set from the admin who registered the teacher
  // Null until the teacher first signs into the mobile app with a matching
  // email; the mobile app links their Firebase Auth UID here. Login is gated
  // on a teacher record existing — see FIREBASE_SETUP.md.
  authUid?: string | null;
}

export type CreateTeacherInput = Omit<Teacher, "id" | "employeeId" | "dateAdded" | "status">;

export interface Student {
  id: string;
  name: string;
  icNumber: string; // MyKad / IC number
  classGroup: string;
  source: "manual" | "csv";
  status: "verified" | "pending" | "error";
  studentId: string; // e.g. STU-08821
  batchId?: string;
}

export type CreateStudentInput = Omit<Student, "id" | "studentId" | "source" | "status">;

export interface ClassGroup {
  id: string;
  name: string; // e.g. "4 Bestari"
  academicYear: number;
  room: string;
  droidId?: string;
}

export interface SchoolSettings {
  recessTime: string; // e.g. "10:00" — global recess slot for all classrooms
}

export type CreateClassGroupInput = Omit<ClassGroup, "id">;

export interface Droid {
  id: string;
  droidId: string; // e.g. DRD-001
  serialNumber: string; // e.g. EB-9921-X1
  assignedRoom: string;
  firmware: string; // e.g. v2.1.4
  battery: number | null; // 0–100; null when the droid can't read a battery (e.g. a plain power bank)
  lastPing: string; // relative string e.g. "2 mins ago"
  lastPingAt?: string; // ISO time of the last heartbeat; absent until the droid first reports in
  status: "active" | "inactive" | "offline";
  telemetryNotes?: string; // the admin's own notes
  health?: DroidHealth; // reported with every heartbeat
}

// The droid's condition from its last heartbeat. Anything the Pi couldn't read is missing.
export interface DroidHealth {
  cpuTempC?: number;
  wifiSignalDbm?: number;   // e.g. -55 (good) to -80 (poor)
  uptimeSec?: number;
  underVoltage?: boolean;   // the power supply is too weak, now or since boot
  cameraOk?: boolean;
  micOk?: boolean;
  inLesson?: boolean;
  ipAddress?: string;
}

export type CreateDroidInput = Omit<Droid, "id" | "droidId" | "battery" | "lastPing" | "status" | "health">;

// One entry of the backend's audit trail (who did what, never the data itself)
export interface AuditLogEntry {
  id: string;
  userId: string | null;
  role: string | null;
  email: string | null;
  action: string;     // view | create | update | delete | login | login_failed
  entity: string;     // e.g. students, teachers, droids
  targetId: string | null;
  statusCode?: number;
  ip?: string;
  timestamp: string;
}

export type SessionDay = "monday" | "tuesday" | "wednesday" | "thursday" | "friday";

export interface ClassSession {
  id: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  classGroup: string;
  startTime: string; // "08:00"
  endTime: string;   // "09:30"
  day: SessionDay;
  status: "ongoing" | "scheduled" | "completed";
  color?: string;
  // Teacher attendance — set when the teacher checks in via the droid (UC-10).
  // Drives the dashboard "late" alert; the alert clears once checkedIn is true.
  checkedIn?: boolean;
  checkInTime?: string; // "HH:MM"
}

export type CreateClassSessionInput = Omit<ClassSession, "id" | "status">;

// Written by the admin app, delivered by the mobile app (FCM, separate repo).
export interface AppNotification {
  id: string;
  teacherId: string;
  type: "relief" | "late";
  message: string;
  sessionId?: string;
  read: boolean;
  createdAt: string; // ISO
}

export type CreateNotificationInput = Omit<AppNotification, "id" | "read" | "createdAt">;

export type DroidStatus = "ACTIVE" | "INACTIVE" | "OFFLINE";
export type BadgeVariant = "success" | "warning" | "error" | "neutral" | "info";

// Used in CSV batch upload
export interface StudentCSVRow {
  name: string;
  icNumber: string;
  classGroup: string;
  rowNumber: number;
  status: "valid" | "invalid";
  errorReason?: string;
}

// ── Reports ─────────────────────────────────────────────────────────────────

export type EngagementLevel = "high" | "medium" | "low" | "absent";

export interface StudentEngagement {
  studentId: string;
  studentName: string;
  engagementLevel: EngagementLevel;
  focusScore: number;          // 0–100
  distractedCount: number;
  participationScore: number;  // 0–100
  // Recorded by the droid; older reports may not have them.
  avgEAR?: number;
  avgMAR?: number;
  poseDistribution?: Record<string, number>;        // forward / down / side / away, % of frames
  expressionDistribution?: Record<string, number>;  // attentive / neutral / drowsy / yawning
  postureDistribution?: Record<string, number>;     // hand_raised / leaning_in / neutral / head_down / slouched
  stateDistribution?: Record<string, number>;       // focused / engaged / distracted / spacing_out / sleepy / anxious
  timeline?: TimelinePoint[];                       // one point per droid scan of this student
}

// One droid scan of one student. `t` is seconds into the lesson; `at` is the exact
// clock time of the scan (ISO), which older reports do not have.
export interface TimelinePoint {
  t: number;
  score: number;               // focus 0–100
  at?: string;
  pose?: string;
  expression?: string;
  posture?: string;
}

// One droid scan of the whole class, if the droid sends them.
export interface ScanRecord {
  at: string;                  // ISO time of the scan
  facesDetected: number;
  avgScore: number;            // class focus 0–100
  level?: EngagementLevel;
  noise?: number;              // room loudness 0–1
}

export interface DroidObservation {
  timestamp: string;           // "HH:MM"
  note: string;
  type: "engagement" | "distraction" | "participation" | "general";
}

export interface SessionReport {
  id: string;
  date: string;                // "YYYY-MM-DD"
  subject: string;
  classGroup: string;
  teacherName: string;
  droidId: string;
  startTime: string;
  endTime: string;
  overallEngagement: EngagementLevel;
  avgFocusScore: number;
  studentEngagements: StudentEngagement[];
  droidObservations: DroidObservation[];
  status: "completed" | "in_progress";
  noiseDistribution?: Record<string, number>;       // quiet / moderate / loud, % of the lesson
  startedAt?: string;          // ISO, set by the backend from date + startTime
  scans?: ScanRecord[];
}

export interface MonthlyReportSummary {
  month: number;
  year: number;
  classGroup: string;
  totalSessions: number;
  completedSessions: number;
  avgEngagement: number;
  subjectBreakdown: Array<{ subject: string; avgEngagement: number; sessionCount: number }>;
  sessionReports: SessionReport[];
}
