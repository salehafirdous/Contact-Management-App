"use client";

import { useMemo } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/lib/auth/context";
import { getUserLocationLabel } from "@/lib/permissions";
import {
  formatDate,
  formatDateTime,
  formatRoleLabel,
  isInCurrentMonth,
} from "@/lib/utils/format";
import { formatUSPhone } from "@/lib/utils/phone";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  ArrowRight,
  Building2,
  Contact2,
  MapPin,
  ShieldAlert,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from "lucide-react";

export default function DashboardPage() {
  const {
    currentUser,
    permissions,
    accessibleContacts,
    accessibleUsers,
    accessibleAuditLogs,
    users,
  } = useApp();

  const stats = useMemo(() => {
    const active = accessibleContacts.filter((c) => c.status === "Active");
    const inactive = accessibleContacts.filter((c) => c.status === "Inactive");
    const addedThisMonth = accessibleContacts.filter((c) =>
      isInCurrentMonth(c.createdAt)
    );
    const uniqueZips = new Set(accessibleContacts.map((c) => c.zipCode));
    const uniqueCities = new Set(accessibleContacts.map((c) => c.city));
    return {
      totalActive: active.length,
      addedThisMonth: addedThisMonth.length,
      totalInactive: inactive.length,
      zipCount: uniqueZips.size,
      cityCount: uniqueCities.size,
    };
  }, [accessibleContacts]);

  const zipDistribution = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of accessibleContacts) {
      counts.set(c.zipCode, (counts.get(c.zipCode) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([zip, count]) => ({ name: zip, contacts: count }))
      .sort((a, b) => b.contacts - a.contacts)
      .slice(0, 8);
  }, [accessibleContacts]);

  const regionDistribution = useMemo(() => {
    const useStateGrouping = currentUser?.role === "country_nigran";
    const counts = new Map<string, number>();
    for (const c of accessibleContacts) {
      const key = useStateGrouping ? c.state : c.city;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return {
      label: useStateGrouping ? "Contacts by State" : "Contacts by City",
      data: Array.from(counts.entries())
        .map(([name, contacts]) => ({ name, contacts }))
        .sort((a, b) => b.contacts - a.contacts)
        .slice(0, 8),
    };
  }, [accessibleContacts, currentUser?.role]);

  const recentContacts = useMemo(() => {
    return [...accessibleContacts]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 6);
  }, [accessibleContacts]);

  const recentActivity = useMemo(() => {
    return accessibleAuditLogs.slice(0, 6);
  }, [accessibleAuditLogs]);

  // System Admin Dashboard (No unrestricted contact data access)
  if (currentUser?.role === "system_admin") {
    const activeUsers = users.filter((u) => u.status === "Active").length;
    const inactiveUsers = users.filter((u) => u.status === "Inactive").length;
    const roleCounts = [
      "country_nigran",
      "state_nigran",
      "city_nigran",
      "zip_nigran",
      "system_admin",
    ].map((r) => ({
      name: formatRoleLabel(r as typeof currentUser.role).replace(" Nigran", ""),
      users: users.filter((u) => u.role === r).length,
    }));

    return (
      <AppShell>
        <div className="space-y-6">
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 flex items-start gap-3">
            <ShieldAlert className="h-4 w-4 text-amber-700 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-amber-900">
                System Administration Scope
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                Per organization privacy rules, System Admin manages user
                accounts, technical audit logs, and demo data, without
                unrestricted access to community contact records.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <MetricCard
              label="Total Platform Users"
              value={users.length}
              sublabel="All hierarchy levels"
              icon={<Users className="h-4 w-4 text-slate-600" />}
            />
            <MetricCard
              label="Active Accounts"
              value={activeUsers}
              sublabel="Enabled for access"
              icon={<UserCheck className="h-4 w-4 text-emerald-600" />}
            />
            <MetricCard
              label="Inactive Accounts"
              value={inactiveUsers}
              sublabel="Suspended or disabled"
              icon={<UserX className="h-4 w-4 text-slate-500" />}
            />
            <MetricCard
              label="Audit Log Events"
              value={accessibleAuditLogs.length}
              sublabel="Tracked system actions"
              icon={<Activity className="h-4 w-4 text-blue-600" />}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rounded-lg border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Users by Role
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Distribution across hierarchical Nigran levels
              </p>
              <div className="h-64 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={roleCounts}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12, fill: "#64748b" }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: "#64748b" }}
                    />
                    <Tooltip />
                    <Bar dataKey="users" fill="#1e293b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Recent Audit Activity
                </h2>
                <Link
                  href="/audit-log"
                  className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  View all <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="divide-y divide-slate-100">
                {recentActivity.map((log) => (
                  <div key={log.id} className="py-2.5">
                    <p className="text-xs text-slate-800">{log.description}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {log.userName} · {formatDateTime(log.timestamp)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Scope Summary Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl skeuo-surface px-4 py-3.5">
          <div>
            <p className="text-xs text-indigo-600 font-medium">
              Viewing statistics within your assigned scope
            </p>
            <p className="text-sm font-semibold text-slate-900 mt-0.5">
              {currentUser ? getUserLocationLabel(currentUser) : ""} ·{" "}
              {currentUser?.genderGroup} Group
            </p>
          </div>
          <div className="flex items-center gap-2">
            {permissions.canManageUsers && (
              <Link
                href="/users"
                className="rounded-lg skeuo-btn-secondary px-3 py-1.5 text-xs font-medium"
              >
                Manage Users ({accessibleUsers.length})
              </Link>
            )}
            {permissions.canViewContacts && (
              <Link
                href="/contacts"
                className="rounded-lg skeuo-btn-primary px-3 py-1.5 text-xs font-medium"
              >
                Open Contacts
              </Link>
            )}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label="Active Contacts"
            value={stats.totalActive}
            sublabel={`Within ${currentUser?.genderGroup} Group scope`}
            icon={<Contact2 className="h-4 w-4 text-indigo-600" />}
            iconBg="bg-indigo-50 border-indigo-100"
          />
          <MetricCard
            label="Added This Month"
            value={stats.addedThisMonth}
            sublabel="New records in current month"
            icon={<UserPlus className="h-4 w-4 text-emerald-600" />}
            iconBg="bg-emerald-50 border-emerald-100"
          />
          <MetricCard
            label="Inactive Contacts"
            value={stats.totalInactive}
            sublabel="Deactivated records"
            icon={<UserX className="h-4 w-4 text-amber-600" />}
            iconBg="bg-amber-50 border-amber-100"
          />
          <MetricCard
            label={
              currentUser?.role === "zip_nigran"
                ? "Assigned ZIPs"
                : "Covered ZIP Codes"
            }
            value={
              currentUser?.role === "zip_nigran"
                ? currentUser.assignedZipCodes.length
                : stats.zipCount
            }
            sublabel={
              currentUser?.role === "country_nigran"
                ? `Across ${stats.cityCount} cities`
                : `In ${currentUser ? getUserLocationLabel(currentUser) : ""}`
            }
            icon={<MapPin className="h-4 w-4 text-sky-600" />}
            iconBg="bg-sky-50 border-sky-100"
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl skeuo-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Contacts by ZIP Code
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Top ZIP codes in your accessible scope
                </p>
              </div>
              <MapPin className="h-4 w-4 text-slate-400" />
            </div>
            <div className="h-64 mt-4">
              {zipDistribution.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No contact records available yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={zipDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12, fill: "#64748b" }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: "#64748b" }}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="contacts"
                      fill="#4f46e5"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="rounded-xl skeuo-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {regionDistribution.label}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Geographic distribution of accessible contacts
                </p>
              </div>
              <Building2 className="h-4 w-4 text-slate-400" />
            </div>
            <div className="h-64 mt-4">
              {regionDistribution.data.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No regional data available yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={regionDistribution.data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12, fill: "#64748b" }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 12, fill: "#64748b" }}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="contacts"
                      fill="#0d9488"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Recently Added Contacts & Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-xl skeuo-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Recently Added Contacts
              </h2>
              <Link
                href="/contacts"
                className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1"
              >
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Phone</th>
                    <th className="px-4 py-2.5">Location</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Added</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {recentContacts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-slate-500"
                      >
                        No contacts in your scope yet.
                      </td>
                    </tr>
                  ) : (
                    recentContacts.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-medium text-slate-900">
                          {c.name}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-slate-600">
                          {formatUSPhone(c.phone)}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">
                          {c.city}, {c.state} · {c.zipCode}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-4 py-2.5 text-slate-500">
                          {formatDate(c.createdAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl skeuo-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Recent Activity
              </h2>
              {permissions.canViewAuditLogs && (
                <Link
                  href="/audit-log"
                  className="text-xs font-medium text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  Audit log <ArrowRight className="h-3 w-3" />
                </Link>
              )}
            </div>
            <div className="divide-y divide-slate-100 px-5">
              {recentActivity.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  No recent activity recorded in your scope.
                </p>
              ) : (
                recentActivity.map((log) => (
                  <div key={log.id} className="py-3">
                    <p className="text-xs text-slate-800 leading-snug">
                      {log.description}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {log.userName} · {formatDateTime(log.timestamp)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function MetricCard({
  label,
  value,
  sublabel,
  icon,
  iconBg = "bg-slate-50 border-slate-100",
}: {
  label: string;
  value: number;
  sublabel: string;
  icon: React.ReactNode;
  iconBg?: string;
}) {
  return (
    <div className="rounded-xl skeuo-card-interactive p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <div
          className={`flex h-7 w-7 items-center justify-center rounded-lg border skeuo-icon-well ${iconBg}`}
        >
          {icon}
        </div>
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-[11px] text-slate-500">{sublabel}</p>
    </div>
  );
}
