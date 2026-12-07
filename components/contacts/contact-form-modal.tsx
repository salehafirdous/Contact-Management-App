"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useApp } from "@/lib/auth/context";
import { canAccessZipCode } from "@/lib/permissions";
import { formatUSPhone, normalizeUSPhone } from "@/lib/utils/phone";
import { lookupZip } from "@/lib/utils/zip-lookup";
import { ContactFormValues, contactSchema } from "@/lib/validation/schemas";
import { Contact } from "@/types";
import { AlertTriangle, CheckCircle2, Loader2, X } from "lucide-react";

interface ContactFormModalProps {
  open: boolean;
  editingContact: Contact | null;
  onClose: () => void;
}

export function ContactFormModal({
  open,
  editingContact,
  onClose,
}: ContactFormModalProps) {
  const { currentUser, contacts, settings, createContact, updateContact } =
    useApp();
  const [confirmDuplicate, setConfirmDuplicate] = useState(false);
  const [scopeError, setScopeError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      zipCode: "",
      city: "",
      state: "",
      occupation: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    setConfirmDuplicate(false);
    setScopeError(null);
    if (editingContact) {
      reset({
        name: editingContact.name,
        phone: formatUSPhone(editingContact.phone),
        email: editingContact.email,
        zipCode: editingContact.zipCode,
        city: editingContact.city,
        state: editingContact.state,
        occupation: editingContact.occupation,
      });
    } else {
      reset({
        name: "",
        phone: "",
        email: "",
        zipCode: "",
        city: "",
        state: "",
        occupation: "",
      });
    }
  }, [open, editingContact, reset]);

  const watchedZip = watch("zipCode");
  const watchedPhone = watch("phone");

  // Auto-populate city & state from ZIP lookup dataset
  useEffect(() => {
    const cleaned = watchedZip?.trim() ?? "";
    if (/^\d{5}$/.test(cleaned)) {
      const match = lookupZip(cleaned);
      if (match) {
        setValue("city", match.city, { shouldValidate: true });
        setValue("state", match.state, { shouldValidate: true });
        setScopeError(null);
      } else {
        setValue("city", "");
        setValue("state", "");
      }
    }
  }, [watchedZip, setValue]);

  const duplicateMatch = useMemo(() => {
    const normalized = normalizeUSPhone(watchedPhone ?? "");
    if (!normalized) return null;
    return (
      contacts.find(
        (c) =>
          c.phone === normalized &&
          (!editingContact || c.id !== editingContact.id)
      ) ?? null
    );
  }, [watchedPhone, contacts, editingContact]);

  if (!open || !currentUser) return null;

  const onSubmit = async (values: ContactFormValues) => {
    setScopeError(null);

    if (
      !canAccessZipCode(currentUser, values.zipCode, values.city, values.state)
    ) {
      setScopeError(
        `ZIP ${values.zipCode} (${values.city}, ${values.state}) is outside your assigned geographical scope.`
      );
      return;
    }

    if (duplicateMatch && settings.requireDuplicateConfirm && !confirmDuplicate) {
      return;
    }

    setSaving(true);
    await new Promise((r) => setTimeout(r, 150));

    if (editingContact) {
      updateContact(editingContact.id, {
        name: values.name,
        phone: values.phone,
        email: values.email,
        zipCode: values.zipCode,
        city: values.city,
        state: values.state,
        occupation: values.occupation,
      });
    } else {
      createContact({
        name: values.name,
        phone: values.phone,
        email: values.email,
        zipCode: values.zipCode,
        city: values.city,
        state: values.state,
        occupation: values.occupation,
      });
    }

    setSaving(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white shadow-xl my-8">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="contact-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              {editingContact ? "Edit Contact" : "Add New Contact"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Assigned automatically to{" "}
              <span className="font-medium text-slate-700">
                {currentUser.genderGroup} Group
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
          {scopeError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
              {scopeError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Tariq Al-Mansoor"
              {...register("name")}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
            {errors.name && (
              <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                US Phone Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                placeholder="+1 (713) 555-0199"
                {...register("phone")}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.phone.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                placeholder="name@example.com"
                {...register("email")}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.email.message}
                </p>
              )}
            </div>
          </div>

          {duplicateMatch && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900">
                  <p className="font-semibold">Duplicate phone number detected</p>
                  <p className="mt-0.5 text-amber-800">
                    Matches{" "}
                    <span className="font-medium">{duplicateMatch.name}</span> (
                    {duplicateMatch.city}, {duplicateMatch.state} ·{" "}
                    {duplicateMatch.status}).
                  </p>
                </div>
              </div>
              {settings.requireDuplicateConfirm && (
                <label className="flex items-center gap-2 text-xs font-medium text-amber-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmDuplicate}
                    onChange={(e) => setConfirmDuplicate(e.target.checked)}
                    className="rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                  />
                  Confirm saving despite duplicate phone number
                </label>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                ZIP Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                maxLength={5}
                placeholder="77056"
                {...register("zipCode")}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              {errors.zipCode && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.zipCode.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                City (Auto-filled)
              </label>
              <input
                type="text"
                readOnly
                placeholder="City"
                {...register("city")}
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                State (Auto-filled)
              </label>
              <input
                type="text"
                readOnly
                placeholder="State"
                {...register("state")}
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 focus:outline-none"
              />
            </div>
          </div>

          {lookupZip(watchedZip ?? "") && (
            <p className="text-[11px] text-emerald-700 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              ZIP matched: {watch("city")}, {watch("state")}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Occupation
              </label>
              <input
                type="text"
                placeholder="e.g. Civil Engineer"
                {...register("occupation")}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              {errors.occupation && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.occupation.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Gender Group (Locked)
              </label>
              <input
                type="text"
                readOnly
                value={`${currentUser.genderGroup} Group`}
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                saving ||
                Boolean(
                  duplicateMatch &&
                    settings.requireDuplicateConfirm &&
                    !confirmDuplicate
                )
              }
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingContact ? "Save Changes" : "Create Contact"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
