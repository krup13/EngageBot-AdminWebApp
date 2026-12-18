"use client";

import { useEffect, useState } from "react";
import { ScrollText, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { getAuditLogs } from "@/lib/api/audit-logs";
import type { AuditLogEntry } from "@/lib/types";

const PAGE_SIZE = 100;

// Areas the backend records. Reads are only recorded where personal data is shown.
const ENTITIES: { value: string; label: string }[] = [
  { value: "", label: "All areas" },
  { value: "auth", label: "Sign-ins & passwords" },
  { value: "teachers", label: "Teachers" },
  { value: "students", label: "Students" },
  { value: "pending-faces", label: "Unlabelled faces" },
  { value: "class-groups", label: "Classrooms" },
  { value: "droids", label: "Droids" },
  { value: "schedules", label: "Schedules" },
  { value: "reports", label: "Reports" },
  { value: "emotion", label: "Emotion research data" },
  { value: "subjects", label: "Subjects" },
  { value: "settings", label: "Settings" },
  { value: "notifications", label: "Notifications" },
  { value: "audit-logs", label: "Audit log" },
];
const ENTITY_LABEL = Object.fromEntries(ENTITIES.map((e) => [e.value, e.label]));

const ACTIONS: Record<string, { label: string; variant: "success" | "warning" | "error" | "neutral" | "info" }> = {
  login: { label: "Signed in", variant: "success" },
  login_failed: { label: "Failed sign-in", variant: "error" },
  create: { label: "Created", variant: "info" },
  update: { label: "Changed", variant: "warning" },
  delete: { label: "Deleted", variant: "error" },
  view: { label: "Viewed", variant: "neutral" },
};

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kuala_Lumpur",
  day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit",
});

const selectCls =
  "rounded-lg border border-border px-3 py-2.5 text-sm bg-surface outline-none focus:border-primary focus:ring-1 focus:ring-primary";

export default function AuditLogsPage() {
  const [entity, setEntity] = useState("");
  const [action, setAction] = useState("");
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Newest entries for the chosen area; runs again on Refresh.
  useEffect(() => {
    let cancelled = false;
    getAuditLogs({ entity: entity || undefined, limit: PAGE_SIZE })
      .then((page) => {
        if (cancelled) return;
        setLogs(page);
        setHasMore(page.length === PAGE_SIZE);
        setError(null);
      })
      .catch((e) => { if (!cancelled) setError(e instanceof Error ? e.message : "Could not load the audit log."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [entity, reloadKey]);

  function reload(nextEntity = entity) {
    setLoading(true);
    setEntity(nextEntity);
    setReloadKey((k) => k + 1);
  }

  async function loadOlder() {
    const oldest = logs[logs.length - 1];
    if (!oldest) return;
    setLoadingMore(true);
    try {
      const page = await getAuditLogs({ entity: entity || undefined, before: oldest.timestamp, limit: PAGE_SIZE });
      setLogs((prev) => [...prev, ...page]);
      setHasMore(page.length === PAGE_SIZE);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load older entries.");
    } finally {
      setLoadingMore(false);
    }
  }

  // The backend filters by area; the action filter applies to what is loaded.
  const shown = action ? logs.filter((l) => l.action === action) : logs;

  return (
    <div className="p-6">
      <div className="flex items-start justify-between mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text">Audit Log</h2>
          <p className="text-sm text-muted mt-1">
            Who signed in, and who created, changed, deleted or viewed personal data. The data itself is never recorded.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => reload()} loading={loading}>
          <RefreshCw size={14} />
          Refresh
        </Button>
      </div>

      <div className="flex items-center gap-3 mb-5 flex-wrap">
        <select aria-label="Area" value={entity} onChange={(e) => reload(e.target.value)} className={selectCls}>
          {ENTITIES.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}
        </select>
        <select aria-label="Action" value={action} onChange={(e) => setAction(e.target.value)} className={selectCls}>
          <option value="">All actions</option>
          {Object.entries(ACTIONS).map(([value, a]) => <option key={value} value={value}>{a.label}</option>)}
        </select>
        <span className="text-sm text-muted ml-auto">
          Showing <strong>{shown.length}</strong> {shown.length === 1 ? "entry" : "entries"}
        </span>
      </div>

      {error && (
        <p className="text-sm text-error bg-error-bg border border-error-border rounded-lg px-3 py-2 mb-4">{error}</p>
      )}

      <div className="bg-surface rounded-xl border border-border overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-subtle">
              {["Time", "Who", "Action", "Area", "Record", "IP address"].map((h) => (
                <th key={h} className="text-left text-xs font-medium text-muted uppercase tracking-wide px-4 py-3 whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {shown.map((l) => {
              const a = ACTIONS[l.action] ?? { label: l.action, variant: "neutral" as const };
              return (
                <tr key={l.id} className="hover:bg-subtle transition-colors">
                  <td className="px-4 py-2.5 text-xs text-muted whitespace-nowrap font-mono">{timeFormat.format(new Date(l.timestamp))}</td>
                  <td className="px-4 py-2.5">
                    <p className="text-text">{l.email ?? "Unknown"}</p>
                    {l.role && <p className="text-xs text-muted">{l.role.replace("_", " ")}</p>}
                  </td>
                  <td className="px-4 py-2.5"><Badge label={a.label} variant={a.variant} /></td>
                  <td className="px-4 py-2.5 text-text whitespace-nowrap">{ENTITY_LABEL[l.entity] ?? l.entity}</td>
                  <td className="px-4 py-2.5 text-xs text-muted font-mono break-all">{l.targetId ?? "—"}</td>
                  <td className="px-4 py-2.5 text-xs text-muted font-mono whitespace-nowrap">{l.ip ?? "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {!loading && shown.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <ScrollText size={32} className="text-muted mb-3" />
            <p className="text-sm font-medium text-text">No entries</p>
            <p className="text-xs text-muted mt-1">
              {action && logs.length > 0 ? "None of the loaded entries match. Try loading older ones." : "Nothing recorded for this area yet."}
            </p>
          </div>
        )}

        {hasMore && (
          <div className="px-5 py-3 border-t border-border flex justify-center">
            <Button size="sm" variant="ghost" onClick={loadOlder} loading={loadingMore}>Load older entries</Button>
          </div>
        )}
      </div>
    </div>
  );
}
