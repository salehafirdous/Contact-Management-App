"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useApp } from "@/lib/auth/context";
import { formatRoleLabel } from "@/lib/utils/format";
import { formatUSPhone } from "@/lib/utils/phone";
import {
  getAllStates,
  getCitiesByState,
  getZipsByCity,
} from "@/lib/utils/zip-lookup";
import { UserFormValues, userSchema } from "@/lib/validation/schemas";
import { Role, User } from "@/types";
import { Loader2, X } from "lucide-react";

interface UserFormModalProps {
  open: boolean;
  editingUser: User | null;
  onClose: () => void;
}

export function UserFormModal({
  open,
  editingUser,
  onClose,
}: UserFormModalProps) {
  const { currentUser, permissions, createUser, updateUser } = useApp();
  const [saving, setSaving] = useState(false);

  const allowedRoles = permissions.creatableRoles;
  const defaultRole: Role = allowedRoles[0] ?? "zip_nigran";

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      genderGroup: currentUser?.genderGroup ?? "Male",
      role: defaultRole,
      state: currentUser?.state ?? "Texas",
      city: currentUser?.city ?? "Houston",
      assignedZipCodes: [],
      status: "Active",
    },
  });

  useEffect(() => {
    if (!open || !currentUser) return;
    if (editingUser) {
      reset({
        name: editingUser.name,
        email: editingUser.email,
        phone: formatUSPhone(editingUser.phone),
        genderGroup: editingUser.genderGroup,
        role: editingUser.role,
        state: editingUser.state ?? currentUser.state ?? "Texas",
        city: editingUser.city ?? currentUser.city ?? "",
        assignedZipCodes: editingUser.assignedZipCodes ?? [],
        status: editingUser.status,
      });
    } else {
      const initialState = currentUser.state ?? "Texas";
      const initialCity =
        currentUser.city ??
        (defaultRole === "city_nigran" || defaultRole === "zip_nigran"
          ? getCitiesByState(initialState)[0] ?? ""
          : "");
      reset({
        name: "",
        email: "",
        phone: "",
        genderGroup: currentUser.genderGroup,
        role: defaultRole,
        state: initialState,
        city: initialCity,
        assignedZipCodes: [],
        status: "Active",
      });
    }
  }, [open, editingUser, currentUser, defaultRole, reset]);

  const watchedRole = watch("role");
  const watchedState = watch("state");
  const watchedCity = watch("city");
  const watchedZips = watch("assignedZipCodes");

  const availableStates = useMemo(() => {
    if (currentUser?.role === "state_nigran" || currentUser?.role === "city_nigran") {
      return currentUser.state ? [currentUser.state] : getAllStates();
    }
    return getAllStates();
  }, [currentUser]);

  const availableCities = useMemo(() => {
    if (currentUser?.role === "city_nigran") {
      return currentUser.city ? [currentUser.city] : [];
    }
    return getCitiesByState(watchedState);
  }, [currentUser, watchedState]);

  const availableZips = useMemo(() => {
    const cityZips = getZipsByCity(watchedCity, watchedState);
    if (
      currentUser?.role === "city_nigran" &&
      currentUser.assignedZipCodes.length > 0
    ) {
      return cityZips.filter((z) => currentUser.assignedZipCodes.includes(z));
    }
    return cityZips;
  }, [currentUser, watchedCity, watchedState]);

  if (!open || !currentUser) return null;

  const isGenderLocked = currentUser.role !== "system_admin";
  const needsState =
    watchedRole === "state_nigran" ||
    watchedRole === "city_nigran" ||
    watchedRole === "zip_nigran";
  const needsCity =
    watchedRole === "city_nigran" || watchedRole === "zip_nigran";
  const needsZips =
    watchedRole === "zip_nigran" || watchedRole === "city_nigran";

  const toggleZip = (zip: string) => {
    const current = watchedZips ?? [];
    if (current.includes(zip)) {
      setValue(
        "assignedZipCodes",
        current.filter((z) => z !== zip)
      );
    } else {
      setValue("assignedZipCodes", [...current, zip]);
    }
  };

  const onSubmit = async (values: UserFormValues) => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 150));

    const payload = {
      name: values.name,
      email: values.email,
      phone: values.phone,
      genderGroup: isGenderLocked ? currentUser.genderGroup : values.genderGroup,
      role: values.role,
      state: needsState ? values.state : undefined,
      city: needsCity ? values.city : undefined,
      assignedZipCodes: needsZips ? values.assignedZipCodes : [],
      status: values.status,
    };

    if (editingUser) {
      updateUser(editingUser.id, payload);
    } else {
      createUser(payload);
    }
    setSaving(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-modal-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white shadow-xl my-8">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="user-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              {editingUser ? "Edit User & Scope" : "Create New User"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Only roles and scopes permitted under your hierarchy are shown.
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
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Full Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Salman Haider"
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
                Email <span className="text-rose-500">*</span>
              </label>
              <input
                type="email"
                placeholder="name@communityusa.org"
                {...register("email")}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                US Phone <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                placeholder="+1 (713) 555-0140"
                {...register("phone")}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.phone.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Role
              </label>
              <select
                {...register("role")}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {allowedRoles.map((r) => (
                  <option key={r} value={r}>
                    {formatRoleLabel(r)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Gender Group {isGenderLocked && "(Locked)"}
              </label>
              <select
                disabled={isGenderLocked}
                {...register("genderGroup")}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50 disabled:text-slate-600 focus:border-blue-600 focus:outline-none"
              >
                <option value="Male">Male Group</option>
                <option value="Female">Female Group</option>
              </select>
            </div>
          </div>

          {needsState && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Assigned State
                </label>
                <select
                  {...register("state")}
                  onChange={(e) => {
                    setValue("state", e.target.value);
                    const firstCity = getCitiesByState(e.target.value)[0] ?? "";
                    setValue("city", firstCity);
                    setValue("assignedZipCodes", []);
                  }}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {availableStates.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {needsCity && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Assigned City
                  </label>
                  <select
                    {...register("city")}
                    onChange={(e) => {
                      setValue("city", e.target.value);
                      setValue("assignedZipCodes", []);
                    }}
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    {availableCities.map((ct) => (
                      <option key={ct} value={ct}>
                        {ct}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {needsZips && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Assigned ZIP Codes ({watchedZips?.length ?? 0} selected)
              </label>
              <div className="flex flex-wrap gap-1.5 rounded-md border border-slate-200 bg-slate-50/70 p-2.5 max-h-32 overflow-y-auto">
                {availableZips.length === 0 ? (
                  <span className="text-xs text-slate-400">
                    Select a city to choose ZIP codes.
                  </span>
                ) : (
                  availableZips.map((zip) => {
                    const selected = (watchedZips ?? []).includes(zip);
                    return (
                      <button
                        key={zip}
                        type="button"
                        onClick={() => toggleZip(zip)}
                        className={`rounded border px-2 py-1 text-xs font-mono transition-colors ${
                          selected
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {zip}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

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
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingUser ? "Save Changes" : "Create User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
