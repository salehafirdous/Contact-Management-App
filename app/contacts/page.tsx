"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/lib/auth/context";
import { formatDate } from "@/lib/utils/format";
import { formatUSPhone } from "@/lib/utils/phone";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ContactFormModal } from "@/components/contacts/contact-form-modal";
import { ContactDetailDrawer } from "@/components/contacts/contact-detail-drawer";
import { Contact } from "@/types";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Contact2,
  Edit3,
  Eye,
  Plus,
  Power,
  Search,
  ShieldAlert,
} from "lucide-react";

type SortKey = "date_desc" | "date_asc" | "name_asc" | "name_desc";

export default function ContactsPage() {
  const {
    currentUser,
    permissions,
    accessibleContacts,
    globalSearch,
    setGlobalSearch,
    settings,
    toggleContactStatus,
  } = useApp();

  const [zipFilter, setZipFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [occupationFilter, setOccupationFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "Active" | "Inactive">("all");
  const [sortBy, setSortBy] = useState<SortKey>("date_desc");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [toggleTarget, setToggleTarget] = useState<Contact | null>(null);

  const pageSize = settings.defaultPageSize || 10;

  const filterOptions = useMemo(() => {
    const zips = Array.from(
      new Set(accessibleContacts.map((c) => c.zipCode))
    ).sort();
    const cities = Array.from(
      new Set(accessibleContacts.map((c) => c.city))
    ).sort();
    const occupations = Array.from(
      new Set(accessibleContacts.map((c) => c.occupation).filter(Boolean))
    ).sort();
    return { zips, cities, occupations };
  }, [accessibleContacts]);

  const filteredContacts = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");

    const filtered = accessibleContacts.filter((c) => {
      if (zipFilter !== "all" && c.zipCode !== zipFilter) return false;
      if (cityFilter !== "all" && c.city !== cityFilter) return false;
      if (occupationFilter !== "all" && c.occupation !== occupationFilter)
        return false;
      if (statusFilter !== "all" && c.status !== statusFilter) return false;

      if (q) {
        const matchesName = c.name.toLowerCase().includes(q);
        const matchesEmail = c.email.toLowerCase().includes(q);
        const matchesPhone =
          c.phone.toLowerCase().includes(q) ||
          (qDigits.length >= 3 && c.phone.replace(/\D/g, "").includes(qDigits));
        if (!matchesName && !matchesEmail && !matchesPhone) return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case "name_asc":
          return a.name.localeCompare(b.name);
        case "name_desc":
          return b.name.localeCompare(a.name);
        case "date_asc":
          return (
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
          );
        case "date_desc":
        default:
          return (
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
      }
    });
  }, [
    accessibleContacts,
    globalSearch,
    zipFilter,
    cityFilter,
    occupationFilter,
    statusFilter,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredContacts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedContacts = filteredContacts.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const selectedContact =
    accessibleContacts.find((c) => c.id === selectedContactId) ?? null;

  if (!permissions.canViewContacts) {
    return (
      <AppShell>
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5" />}
          title="Contact Directory Restricted"
          description={`${
            currentUser?.role === "system_admin"
              ? "System Admin accounts do not have access to community contact records."
              : "You do not have permission to view contacts."
          }`}
        />
      </AppShell>
    );
  }

  const handleOpenCreate = () => {
    setEditingContact(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (contact: Contact) => {
    setSelectedContactId(null);
    setEditingContact(contact);
    setFormOpen(true);
  };

  const resetFilters = () => {
    setGlobalSearch("");
    setZipFilter("all");
    setCityFilter("all");
    setOccupationFilter("all");
    setStatusFilter("all");
    setPage(1);
  };

  return (
    <AppShell>
      <div className="space-y-4">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Community Contacts ({filteredContacts.length})
            </h2>
            <p className="text-xs text-slate-500">
              Showing {currentUser?.genderGroup} Group records within your
              geographical scope
            </p>
          </div>
          {permissions.canCreateContacts && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Add Contact
            </button>
          )}
        </div>

        {/* Filter & Search Bar */}
        <div className="rounded-lg border border-slate-200 bg-white p-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <div className="lg:col-span-2 relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, phone, or email..."
                className="w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={zipFilter}
              onChange={(e) => {
                setZipFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by ZIP code"
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="all">All ZIP Codes</option>
              {filterOptions.zips.map((z) => (
                <option key={z} value={z}>
                  ZIP {z}
                </option>
              ))}
            </select>

            <select
              value={cityFilter}
              onChange={(e) => {
                setCityFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by city"
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="all">All Cities</option>
              {filterOptions.cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={occupationFilter}
              onChange={(e) => {
                setOccupationFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by occupation"
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="all">All Occupations</option>
              {filterOptions.occupations.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(
                    e.target.value as "all" | "Active" | "Inactive"
                  );
                  setPage(1);
                }}
                aria-label="Filter by status"
                className="flex-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="all">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>

              <button
                type="button"
                onClick={() =>
                  setSortBy((prev) =>
                    prev === "date_desc"
                      ? "name_asc"
                      : prev === "name_asc"
                      ? "name_desc"
                      : prev === "name_desc"
                      ? "date_asc"
                      : "date_desc"
                  )
                }
                title="Cycle sort order"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 shrink-0"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">
                  {sortBy === "date_desc"
                    ? "Newest"
                    : sortBy === "date_asc"
                    ? "Oldest"
                    : sortBy === "name_asc"
                    ? "Name A–Z"
                    : "Name Z–A"}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Table or Empty State */}
        {paginatedContacts.length === 0 ? (
          <EmptyState
            icon={<Contact2 className="h-5 w-5" />}
            title="No matching contacts"
            description="No contacts match your current search or filter criteria within your scope."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
            }
          />
        ) : (
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-2.5">Contact Name</th>
                    <th className="px-4 py-2.5">Phone</th>
                    <th className="px-4 py-2.5 hidden md:table-cell">Email</th>
                    <th className="px-4 py-2.5">ZIP</th>
                    <th className="px-4 py-2.5 hidden sm:table-cell">City</th>
                    <th className="px-4 py-2.5 hidden lg:table-cell">
                      Occupation
                    </th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 hidden xl:table-cell">
                      Added Date
                    </th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {paginatedContacts.map((c) => (
                    <tr
                      key={c.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        <button
                          type="button"
                          onClick={() => setSelectedContactId(c.id)}
                          className="text-left hover:text-blue-600 hover:underline"
                        >
                          {c.name}
                        </button>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-700 whitespace-nowrap">
                        <a
                          href={`tel:${c.phone}`}
                          className="hover:text-blue-600 hover:underline"
                        >
                          {formatUSPhone(c.phone)}
                        </a>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 hidden md:table-cell max-w-[180px] truncate">
                        {c.email ? (
                          <a
                            href={`mailto:${c.email}`}
                            className="hover:text-blue-600 hover:underline"
                          >
                            {c.email}
                          </a>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-700">
                        {c.zipCode}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 hidden sm:table-cell">
                        {c.city}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 hidden lg:table-cell">
                        {c.occupation || "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 hidden xl:table-cell whitespace-nowrap">
                        {formatDate(c.createdAt)}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedContactId(c.id)}
                            title="View contact details"
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          {permissions.canEditContacts && (
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(c)}
                              title="Edit contact"
                              className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {permissions.canDeactivateContacts && (
                            <button
                              type="button"
                              onClick={() => setToggleTarget(c)}
                              title={
                                c.status === "Active"
                                  ? "Deactivate contact"
                                  : "Reactivate contact"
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

            {/* Pagination */}
            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/50 px-4 py-2.5 text-xs text-slate-600">
              <span>
                Showing {(safePage - 1) * pageSize + 1}–
                {Math.min(safePage * pageSize, filteredContacts.length)} of{" "}
                {filteredContacts.length}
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

      <ContactFormModal
        open={formOpen}
        editingContact={editingContact}
        onClose={() => setFormOpen(false)}
      />

      <ContactDetailDrawer
        contact={selectedContact}
        onClose={() => setSelectedContactId(null)}
        onEdit={handleOpenEdit}
      />

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={
          toggleTarget?.status === "Active"
            ? "Deactivate Contact?"
            : "Reactivate Contact?"
        }
        description={
          toggleTarget?.status === "Active"
            ? `${toggleTarget.name} will be marked Inactive. You can reactivate them anytime.`
            : `${toggleTarget?.name} will be restored to Active status.`
        }
        confirmLabel={
          toggleTarget?.status === "Active" ? "Deactivate" : "Reactivate"
        }
        variant={toggleTarget?.status === "Active" ? "warning" : "primary"}
        onCancel={() => setToggleTarget(null)}
        onConfirm={() => {
          if (toggleTarget) toggleContactStatus(toggleTarget.id);
          setToggleTarget(null);
        }}
      />
    </AppShell>
  );
}
