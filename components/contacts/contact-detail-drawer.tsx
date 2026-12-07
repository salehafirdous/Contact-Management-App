"use client";

import { useState } from "react";
import { useApp } from "@/lib/auth/context";
import { formatDateTime } from "@/lib/utils/format";
import { formatUSPhone } from "@/lib/utils/phone";
import { GenderBadge, StatusBadge } from "@/components/shared/status-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Contact } from "@/types";
import {
  Briefcase,
  Calendar,
  Edit3,
  Mail,
  MapPin,
  Phone,
  Power,
  Trash2,
  User,
  X,
} from "lucide-react";

interface ContactDetailDrawerProps {
  contact: Contact | null;
  onClose: () => void;
  onEdit: (contact: Contact) => void;
}

export function ContactDetailDrawer({
  contact,
  onClose,
  onEdit,
}: ContactDetailDrawerProps) {
  const { permissions, toggleContactStatus, deleteContact } = useApp();
  const [confirmAction, setConfirmAction] = useState<
    "toggle" | "delete" | null
  >(null);

  if (!contact) return null;

  const isDeactivating = contact.status === "Active";

  return (
    <>
      <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/35">
        <div className="fixed inset-0" onClick={onClose} />
        <div
          className="relative z-10 flex h-full w-full max-w-md flex-col bg-white border-l border-slate-200 shadow-xl"
          role="dialog"
          aria-modal="true"
          aria-label="Contact details"
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900">
                  {contact.name}
                </h2>
                <StatusBadge status={contact.status} />
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <GenderBadge gender={contact.genderGroup} />
                <span className="text-xs text-slate-500">
                  {contact.city}, {contact.state}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-2.5">
              <a
                href={`tel:${contact.phone}`}
                className="flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors"
              >
                <Phone className="h-3.5 w-3.5 text-blue-600" />
                Call Contact
              </a>
              {contact.email ? (
                <a
                  href={`mailto:${contact.email}`}
                  className="flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors"
                >
                  <Mail className="h-3.5 w-3.5 text-blue-600" />
                  Send Email
                </a>
              ) : (
                <span className="flex items-center justify-center gap-2 rounded-md border border-slate-100 bg-slate-50/50 px-3 py-2 text-xs text-slate-400">
                  <Mail className="h-3.5 w-3.5" />
                  No Email
                </span>
              )}
            </div>

            {/* Details List */}
            <div className="rounded-lg border border-slate-200 divide-y divide-slate-100">
              <DetailRow
                icon={<Phone className="h-4 w-4 text-slate-400" />}
                label="Phone Number"
                value={
                  <a
                    href={`tel:${contact.phone}`}
                    className="font-mono text-blue-600 hover:underline"
                  >
                    {formatUSPhone(contact.phone)}
                  </a>
                }
              />
              <DetailRow
                icon={<Mail className="h-4 w-4 text-slate-400" />}
                label="Email Address"
                value={
                  contact.email ? (
                    <a
                      href={`mailto:${contact.email}`}
                      className="text-blue-600 hover:underline break-all"
                    >
                      {contact.email}
                    </a>
                  ) : (
                    <span className="text-slate-400">Not provided</span>
                  )
                }
              />
              <DetailRow
                icon={<MapPin className="h-4 w-4 text-slate-400" />}
                label="Location"
                value={`${contact.city}, ${contact.state} · ZIP ${contact.zipCode}`}
              />
              <DetailRow
                icon={<Briefcase className="h-4 w-4 text-slate-400" />}
                label="Occupation"
                value={contact.occupation || "Not specified"}
              />
              <DetailRow
                icon={<User className="h-4 w-4 text-slate-400" />}
                label="Added By"
                value={contact.addedByName || contact.addedBy}
              />
              <DetailRow
                icon={<Calendar className="h-4 w-4 text-slate-400" />}
                label="Created / Updated"
                value={
                  <div className="space-y-0.5">
                    <p>Created: {formatDateTime(contact.createdAt)}</p>
                    <p className="text-slate-500">
                      Updated: {formatDateTime(contact.updatedAt)}
                    </p>
                  </div>
                }
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="border-t border-slate-200 bg-slate-50 px-6 py-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {permissions.canEditContacts && (
                <button
                  type="button"
                  onClick={() => onEdit(contact)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
              )}
              {permissions.canDeactivateContacts && (
                <button
                  type="button"
                  onClick={() => setConfirmAction("toggle")}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                    isDeactivating
                      ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                      : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  {isDeactivating ? "Deactivate" : "Reactivate"}
                </button>
              )}
            </div>

            {permissions.canDeleteContacts && (
              <button
                type="button"
                onClick={() => setConfirmAction("delete")}
                className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmAction === "toggle"}
        title={isDeactivating ? "Deactivate Contact?" : "Reactivate Contact?"}
        description={
          isDeactivating
            ? `${contact.name} will be marked Inactive and excluded from active outreach lists. You can reactivate them anytime.`
            : `${contact.name} will be restored to Active status.`
        }
        confirmLabel={isDeactivating ? "Deactivate" : "Reactivate"}
        variant={isDeactivating ? "warning" : "primary"}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          toggleContactStatus(contact.id);
          setConfirmAction(null);
          onClose();
        }}
      />

      <ConfirmDialog
        open={confirmAction === "delete"}
        title="Permanently Delete Contact?"
        description={`This will permanently remove ${contact.name} (${formatUSPhone(
          contact.phone
        )}) from LocalStorage. This action cannot be undone.`}
        confirmLabel="Delete Permanently"
        variant="danger"
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          deleteContact(contact.id);
          setConfirmAction(null);
          onClose();
        }}
      />
    </>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 px-4 py-3">
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <div className="mt-0.5 text-xs text-slate-800">{value}</div>
      </div>
    </div>
  );
}
