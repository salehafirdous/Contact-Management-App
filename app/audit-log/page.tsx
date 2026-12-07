"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/lib/auth/context";
import { formatDateTime, formatRoleLabel } from "@/lib/utils/format";
import { EmptyState } from "@/components/shared/empty-state";
import { AuditAction } from "@/types";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Search,
  ShieldAlert,
} from "lucide-react";

const ACTION_LABELS: Record<AuditAction, string> = {
  LOGIN: "Login",
  LOGOUT: "Logout",
  CONTACT_CREATED: "Contact Created",
  CONTACT_UPDATED: "Contact Updated",
  CONTACT_DEACTIVATED: "Contact Deactivated",
  CONTACT_REACTIVATED: "Contact Reactivated",
  CONTACT_DELETED: "Contact Deleted",
  USER_CREATED: "User Created",
  USER_UPDATED: "User Updated",
  USER_DEACTIVATED: "User Deactivated",
  USER_REACTIVATED: "User Reactivated",
  CSV_IMPORTED: "CSV Imported",
  CSV_EXPORTED: "CSV Exported",
  DEMO_DATA_RESET: "Demo Data Reset",
};

export default function AuditLogPage() {
  const { permissions, accessibleAuditLogs, settings } = useApp();
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [userFilter, setUserFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "7d" | "30d">(
    "all"
  );
  const [page, setPage] = useState(1);
  const [nowMs, setNowMs] = useState<number>(0);

  const pageSize = settings.defaultPageSize || 10;

  const uniqueUsers = useMemo(() => {
    const map = new Map<string, string>();
    for (const log of accessibleAuditLogs) {
      map.set(log.userId, log.userName);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [accessibleAuditLogs]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();

    return accessibleAuditLogs.filter((log) => {
      if (actionFilter !== "all" && log.action !== actionFilter) return false;
      if (userFilter !== "all" && log.userId !== userFilter) return false;

      if (dateFilter !== "all" && nowMs > 0) {
        const ts = new Date(log.timestamp).getTime();
        const diffDays = (nowMs - ts) / (1000 * 60 * 60 * 24);
        if (dateFilter === "today" && diffDays > 1) return false;
        if (dateFilter === "7d" && diffDays > 7) return false;
        if (dateFilter === "30d" && diffDays > 30) return false;
      }

      if (q) {
        const match =
          log.description.toLowerCase().includes(q) ||
          log.userName.toLowerCase().includes(q) ||
          log.entityId.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [accessibleAuditLogs, search, actionFilter, userFilter, dateFilter, nowMs]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedLogs = filteredLogs.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  if (!permissions.canViewAuditLogs) {
    return (
      <AppShell>
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5" />}
          title="Audit Log Restricted"
          description="Zip Nigran accounts do not have access to audit logs."
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Audit Log ({filteredLogs.length})
          </h2>
          <p className="text-xs text-slate-500">
            Chronological record of authentication, contact, user, and CSV
            events within your scope.
          </p>
        </div>

        {/* Filters */}
        <div className="rounded-lg border border-slate-200 bg-white p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search description or user..."
              className="w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by action"
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">All Actions</option>
            {(Object.keys(ACTION_LABELS) as AuditAction[]).map((act) => (
              <option key={act} value={act}>
                {ACTION_LABELS[act]}
              </option>
            ))}
          </select>

          <select
            value={userFilter}
            onChange={(e) => {
              setUserFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by user"
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">All Users</option>
            {uniqueUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>

          <select
            value={dateFilter}
            onChange={(e) => {
              setNowMs(Date.now());
              setDateFilter(
                e.target.value as "all" | "today" | "7d" | "30d"
              );
              setPage(1);
            }}
            aria-label="Filter by date range"
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">All Dates</option>
            <option value="today">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
        </div>

        {/* Table */}
        {paginatedLogs.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-5 w-5" />}
            title="No audit events found"
            description="No audit entries match your current filter selection."
          />
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-2.5">Timestamp</th>
                    <th className="px-4 py-2.5">Actor</th>
                    <th className="px-4 py-2.5">Action</th>
                    <th className="px-4 py-2.5">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {paginatedLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 text-slate-500 whitespace-nowrap">
                        {formatDateTime(log.timestamp)}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <p className="font-medium text-slate-900">
                          {log.userName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatRoleLabel(log.userRole)}
                        </p>
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {ACTION_LABELS[log.action] ?? log.action}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {log.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/50 px-4 py-2.5 text-xs text-slate-600">
              <span>
                Showing {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, filteredLogs.length)} of{" "}
                {filteredLogs.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <span className="px-2 font-medium text-slate-700">
                  {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
