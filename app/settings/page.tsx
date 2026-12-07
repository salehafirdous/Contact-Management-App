"use client";

import { useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { useApp } from "@/lib/auth/context";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { RotateCcw, Save } from "lucide-react";

export default function SettingsPage() {
  const { settings, permissions, updateSettings, resetDemoData } = useApp();
  const [orgName, setOrgName] = useState(settings.organizationName);
  const [demoMode, setDemoMode] = useState(settings.demoModeEnabled);
  const [dupConfirm, setDupConfirm] = useState(settings.requireDuplicateConfirm);
  const [pageSize, setPageSize] = useState(settings.defaultPageSize);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      organizationName: orgName.trim() || "US Community Outreach",
      demoModeEnabled: demoMode,
      requireDuplicateConfirm: dupConfirm,
      defaultPageSize: pageSize,
    });
  };

  return (
    <AppShell>
      <div className="max-w-2xl space-y-6">
        <form
          onSubmit={handleSave}
          className="rounded-lg border border-slate-200 bg-white p-6 space-y-5"
        >
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Application Preferences
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure display and validation settings stored in browser
              LocalStorage.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Organization Name
            </label>
            <input
              type="text"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Default Table Page Size
            </label>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="w-40 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value={5}>5 rows</option>
              <option value={10}>10 rows</option>
              <option value={20}>20 rows</option>
            </select>
          </div>

          <div className="space-y-3 pt-1">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={dupConfirm}
                onChange={(e) => setDupConfirm(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-slate-900"
              />
              <div>
                <p className="text-xs font-medium text-slate-800">
                  Require explicit confirmation for duplicate phone numbers
                </p>
                <p className="text-[11px] text-slate-500">
                  Prevents accidental duplicate entries during manual contact
                  creation.
                </p>
              </div>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={demoMode}
                onChange={(e) => setDemoMode(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-slate-900"
              />
              <div>
                <p className="text-xs font-medium text-slate-800">
                  Show Demo Environment switcher in header
                </p>
                <p className="text-[11px] text-slate-500">
                  Enables 1-click role switching during client demonstrations.
                </p>
              </div>
            </label>
          </div>

          <div className="border-t border-slate-100 pt-4 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              <Save className="h-3.5 w-3.5" />
              Save Preferences
            </button>
          </div>
        </form>

        {permissions.canResetDemoData && (
          <div className="rounded-lg border border-amber-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Reset Demo Data
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Restore all contacts, users, and audit logs in LocalStorage to
                their initial presentation state.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800 hover:bg-amber-100 shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Data
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset All Demo Data?"
        description="This will overwrite any contacts, users, and audit logs you created during this session and restore the original seed dataset."
        confirmLabel="Reset Data"
        variant="warning"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoData();
          setConfirmReset(false);
        }}
      />
    </AppShell>
  );
}
