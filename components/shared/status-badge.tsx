import { cn } from "@/lib/utils/cn";
import { EntityStatus, GenderGroup, Role } from "@/types";
import { formatRoleLabel } from "@/lib/utils/format";

export function StatusBadge({ status }: { status: EntityStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium",
        status === "Active"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-slate-100 text-slate-600"
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          status === "Active" ? "bg-emerald-500" : "bg-slate-400"
        )}
      />
      {status}
    </span>
  );
}

export function GenderBadge({ gender }: { gender: GenderGroup }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
        gender === "Male"
          ? "border-sky-200 bg-sky-50 text-sky-800"
          : "border-violet-200 bg-violet-50 text-violet-800"
      )}
    >
      {gender} Group
    </span>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  const styles: Record<Role, string> = {
    country_nigran: "border-indigo-200 bg-indigo-50 text-indigo-800",
    state_nigran: "border-blue-200 bg-blue-50 text-blue-800",
    city_nigran: "border-teal-200 bg-teal-50 text-teal-800",
    zip_nigran: "border-slate-200 bg-slate-100 text-slate-700",
    system_admin: "border-amber-200 bg-amber-50 text-amber-800",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
        styles[role]
      )}
    >
      {formatRoleLabel(role)}
    </span>
  );
}
