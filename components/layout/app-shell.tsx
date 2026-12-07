"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useApp } from "@/lib/auth/context";
import { getUserScopeSummary } from "@/lib/permissions";
import { formatDateTime } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { DemoAccountSwitcher } from "@/components/shared/demo-account-switcher";
import {
  ArrowLeftRight,
  Bell,
  Building2,
  ChevronRight,
  ClipboardList,
  Contact2,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Settings,
  Users,
  X,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  visible: boolean;
}

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/contacts": "Contacts",
  "/users": "Users",
  "/import-export": "Import / Export",
  "/audit-log": "Audit Log",
  "/settings": "Settings",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    isHydrated,
    currentUser,
    permissions,
    settings,
    globalSearch,
    setGlobalSearch,
    accessibleAuditLogs,
    logout,
  } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    if (isHydrated && !currentUser) {
      router.replace("/login");
    }
  }, [isHydrated, currentUser, router]);

  if (!isHydrated || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="flex flex-col items-center gap-2">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800" />
          <p className="text-xs font-medium text-slate-500">
            Loading workspace...
          </p>
        </div>
      </div>
    );
  }

  const navItems: NavItem[] = [
    {
      label: "Dashboard",
      href: "/dashboard",
      icon: LayoutDashboard,
      visible: permissions.canViewDashboard,
    },
    {
      label: "Contacts",
      href: "/contacts",
      icon: Contact2,
      visible: permissions.canViewContacts,
    },
    {
      label: "Users",
      href: "/users",
      icon: Users,
      visible: permissions.canManageUsers,
    },
    {
      label: "Import / Export",
      href: "/import-export",
      icon: ArrowLeftRight,
      visible: permissions.canImportContacts || permissions.canExportContacts,
    },
    {
      label: "Audit Log",
      href: "/audit-log",
      icon: ClipboardList,
      visible: permissions.canViewAuditLogs,
    },
    {
      label: "Settings",
      href: "/settings",
      icon: Settings,
      visible: permissions.canManageSettings,
    },
  ].filter((item) => item.visible);

  const pageTitle = ROUTE_TITLES[pathname] ?? "Workspace";
  const scopeSummary = getUserScopeSummary(currentUser);
  const recentNotifications = accessibleAuditLogs.slice(0, 5);

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (permissions.canViewContacts && pathname !== "/contacts") {
      router.push("/contacts");
    }
  };

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex h-14 items-center gap-2.5 border-b border-slate-200 px-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 text-white">
          <Building2 className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-tight text-slate-900 truncate">
            Contacts Manager
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {settings.organizationName}
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileMenuOpen(false)}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  active ? "text-white" : "text-slate-400"
                )}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 p-3">
        <div className="rounded-md bg-slate-50 border border-slate-200/80 p-2.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Active Scope
          </p>
          <p className="mt-1 text-xs font-medium text-slate-800 leading-snug">
            {scopeSummary}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5 text-slate-500" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-60">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-2 top-3 z-20 rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="hidden sm:flex items-center gap-1 text-[11px] text-slate-400">
                <span>Contacts Manager</span>
                <ChevronRight className="h-3 w-3" />
                <span className="text-slate-600 font-medium">{pageTitle}</span>
              </div>
              <h1 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {permissions.canViewContacts && (
              <form
                onSubmit={handleGlobalSearchSubmit}
                className="hidden md:flex items-center relative w-56 lg:w-64"
              >
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search contacts..."
                  aria-label="Global contact search"
                  className="w-full rounded-md border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </form>
            )}

            {settings.demoModeEnabled && <DemoAccountSwitcher compact />}

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
              >
                <Bell className="h-4 w-4" />
                {recentNotifications.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-blue-600" />
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setNotifOpen(false)}
                  />
                  <div className="absolute right-0 mt-1.5 w-80 rounded-lg border border-slate-200 bg-white shadow-lg z-40 overflow-hidden">
                    <div className="border-b border-slate-100 px-3.5 py-2.5 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-800">
                        Recent Activity
                      </span>
                      {permissions.canViewAuditLogs && (
                        <Link
                          href="/audit-log"
                          onClick={() => setNotifOpen(false)}
                          className="text-[11px] font-medium text-blue-600 hover:underline"
                        >
                          View all
                        </Link>
                      )}
                    </div>
                    <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                      {recentNotifications.length === 0 ? (
                        <p className="px-3.5 py-6 text-center text-xs text-slate-500">
                          No recent activity in your scope.
                        </p>
                      ) : (
                        recentNotifications.map((log) => (
                          <div key={log.id} className="px-3.5 py-2.5">
                            <p className="text-xs text-slate-800 leading-snug">
                              {log.description}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-1">
                              {formatDateTime(log.timestamp)}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* User Profile Pill */}
            <div className="hidden sm:flex items-center gap-2.5 border-l border-slate-200 pl-3">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                {currentUser.name
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")}
              </div>
              <div className="hidden xl:block text-left leading-tight">
                <p className="text-xs font-semibold text-slate-900">
                  {currentUser.name}
                </p>
                <p className="text-[11px] text-slate-500">{scopeSummary}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Scope Banner */}
        <div className="sm:hidden border-b border-slate-200 bg-slate-50 px-4 py-1.5 flex items-center justify-between text-[11px] text-slate-600">
          <span className="truncate font-medium">{scopeSummary}</span>
          <span className="text-slate-400 shrink-0 ml-2">{currentUser.name}</span>
        </div>

        <main className="flex-1 p-4 sm:p-6 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
