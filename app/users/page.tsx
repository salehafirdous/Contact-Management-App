"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/lib/auth/context";
import { getUserLocationLabel } from "@/lib/permissions";
import { formatRoleLabel } from "@/lib/utils/format";
import { formatUSPhone } from "@/lib/utils/phone";
import {
  GenderBadge,
  RoleBadge,
  StatusBadge,
} from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { UserFormModal } from "@/components/users/user-form-modal";
import { Role, User } from "@/types";
import {
  Edit3,
  Plus,
  Power,
  Search,
  ShieldAlert,
  UserPlus,
  Users,
} from "lucide-react";

export default function UsersPage() {
  const {
    currentUser,
    permissions,
    accessibleUsers,
    toggleUserStatus,
  } = useApp();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [toggleTarget, setToggleTarget] = useState<User | null>(null);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accessibleUsers.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      if (q) {
        const match =
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.phone.toLowerCase().includes(q) ||
          getUserLocationLabel(u).toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [accessibleUsers, search, roleFilter, statusFilter]);

  if (!permissions.canManageUsers) {
    return (
      <AppShell>
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5" />}
          title="User Management Restricted"
          description="Zip Nigran accounts do not have permission to create or manage user accounts."
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              User Management ({filteredUsers.length})
            </h2>
            <p className="text-xs text-slate-500">
              {currentUser?.role === "system_admin"
                ? "Manage all platform accounts and access statuses."
                : `Manage subordinate Nigrans within ${currentUser?.genderGroup} Group · ${
                    currentUser ? getUserLocationLabel(currentUser) : ""
                  }`}
            </p>
          </div>
          {permissions.creatableRoles.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setEditingUser(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Create User
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="rounded-lg border border-slate-200 bg-white p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone, location..."
              className="w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter by role"
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">All Roles</option>
            {(
              [
                "country_nigran",
                "state_nigran",
                "city_nigran",
                "zip_nigran",
                "system_admin",
              ] as Role[]
            ).map((r) => (
              <option key={r} value={r}>
                {formatRoleLabel(r)}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="all">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {/* Users Table */}
        {filteredUsers.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="No users found"
            description="No subordinate users match your current filters, or none have been created yet."
            action={
              permissions.creatableRoles.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingUser(null);
                    setModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Create User
                </button>
              )
            }
          />
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-2.5">Name</th>
                    <th className="px-4 py-2.5">Role</th>
                    <th className="px-4 py-2.5 hidden sm:table-cell">Group</th>
                    <th className="px-4 py-2.5">Assigned Scope</th>
                    <th className="px-4 py-2.5 hidden lg:table-cell">Phone</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-slate-900">{u.name}</p>
                        <p className="text-[11px] text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-2.5">
                        <RoleBadge role={u.role} />
                      </td>
                      <td className="px-4 py-2.5 hidden sm:table-cell">
                        {u.role === "system_admin" ? (
                          <span className="text-slate-400">—</span>
                        ) : (
                          <GenderBadge gender={u.genderGroup} />
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {getUserLocationLabel(u)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-600 hidden lg:table-cell">
                        {formatUSPhone(u.phone)}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={u.status} />
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUser(u);
                              setModalOpen(true);
                            }}
                            title="Edit user"
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          {u.id !== currentUser?.id && (
                            <button
                              type="button"
                              onClick={() => setToggleTarget(u)}
                              title={
                                u.status === "Active"
                                  ? "Deactivate user"
                                  : "Activate user"
                              }
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            >
                              <Power className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <UserFormModal
        open={modalOpen}
        editingUser={editingUser}
        onClose={() => setModalOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={
          toggleTarget?.status === "Active"
            ? "Deactivate User Account?"
            : "Activate User Account?"
        }
        description={
          toggleTarget?.status === "Active"
            ? `${toggleTarget.name} will no longer be able to sign in until reactivated.`
            : `${toggleTarget?.name} will be allowed to sign in again.`
        }
        confirmLabel={
          toggleTarget?.status === "Active" ? "Deactivate" : "Activate"
        }
        variant={toggleTarget?.status === "Active" ? "warning" : "primary"}
        onCancel={() => setToggleTarget(null)}
        onConfirm={() => {
          if (toggleTarget) toggleUserStatus(toggleTarget.id);
          setToggleTarget(null);
        }}
      />
    </AppShell>
  );
}
