import type { AuditLogEntry } from "@/lib/types";
import { apiClient } from "@/lib/api-client";

export interface AuditLogQuery {
  entity?: string;
  before?: string; // ISO time: entries older than this, for "Load older"
  limit?: number;  // up to 500
}

export async function getAuditLogs({ entity, before, limit = 100 }: AuditLogQuery = {}): Promise<AuditLogEntry[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (entity) params.set("entity", entity);
  if (before) params.set("before", before);
  return apiClient.get<AuditLogEntry[]>(`/audit-logs?${params}`);
}
