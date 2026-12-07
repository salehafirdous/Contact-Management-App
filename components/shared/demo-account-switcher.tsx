"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/lib/auth/context";
import { getUserLocationLabel } from "@/lib/permissions";
import { formatRoleLabel } from "@/lib/utils/format";
import { Check, ChevronDown, ShieldCheck, Users } from "lucide-react";

const DEMO_ACCOUNT_IDS = [
  "usr_country_male",
  "usr_state_tx_male",
  "usr_city_houston_male",
  "usr_zip_houston_male",
  "usr_country_female",
  "usr_city_houston_female",
  "usr_system_admin",
];

export function DemoAccountSwitcher({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { users, currentUser, loginAsDemoUser } = useApp();
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const demoUsers = users.filter(
    (u) => DEMO_ACCOUNT_IDS.includes(u.id) || u.status === "Active"
  );

  const handleSelect = (userId: string) => {
    const res = loginAsDemoUser(userId);
    setOpen(false);
    if (res.ok) {
      router.push("/dashboard");
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/90 bg-gradient-to-b from-amber-50 to-amber-100/80 px-2.5 py-1 text-xs font-medium text-amber-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_1px_2px_rgba(180,83,9,0.12)] hover:from-amber-100 hover:to-amber-100 transition-all"
        title="Switch demo role for presentation"
      >
        <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
        <span>{compact ? "Demo" : "Demo Environment"}</span>
        <ChevronDown className="h-3 w-3 text-amber-600" />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 mt-1.5 w-80 rounded-lg border border-slate-200 bg-white shadow-lg z-50 overflow-hidden">
            <div className="border-b border-slate-100 bg-slate-50 px-3.5 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-slate-500" />
                <span className="text-xs font-semibold text-slate-800">
                  Switch Demo Account
                </span>
              </div>
              <span className="text-[11px] text-slate-500">
                LocalStorage Session
              </span>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {demoUsers.map((u) => {
                const isCurrent = currentUser?.id === u.id;
                const isInactive = u.status !== "Active";
                return (
                  <button
                    key={u.id}
                    type="button"
                    disabled={isInactive}
                    onClick={() => handleSelect(u.id)}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed flex items-start justify-between gap-2 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-slate-900 truncate">
                          {u.name}
                        </span>
                        {u.role !== "system_admin" && (
                          <span
                            className={`text-[10px] font-medium px-1.5 py-0.2 rounded border ${
                              u.genderGroup === "Male"
                                ? "border-sky-200 bg-sky-50 text-sky-700"
                                : "border-violet-200 bg-violet-50 text-violet-700"
                            }`}
                          >
                            {u.genderGroup}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {formatRoleLabel(u.role)} · {getUserLocationLabel(u)}
                      </p>
                    </div>
                    {isCurrent && (
                      <Check className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
