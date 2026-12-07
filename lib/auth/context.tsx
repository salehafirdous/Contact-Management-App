"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getAccessibleAuditLogs,
  getAccessibleContacts,
  getAccessibleUsers,
  getCurrentUser,
  getUserPermissions,
} from "@/lib/permissions";
import {
  getStoredAuditLogs,
  getStoredContacts,
  getStoredSession,
  getStoredSettings,
  getStoredUsers,
  initializeStorageIfNeeded,
  resetAllDemoData,
  saveStoredAuditLogs,
  saveStoredContacts,
  saveStoredSession,
  saveStoredSettings,
  saveStoredUsers,
} from "@/lib/storage";
import { DEFAULT_SETTINGS } from "@/lib/mock-data/seed";
import { formatRoleLabel, generateId } from "@/lib/utils/format";
import { normalizeUSPhone } from "@/lib/utils/phone";
import {
  AppSettings,
  AuditAction,
  AuditEntityType,
  AuditLog,
  Contact,
  Session,
  User,
  UserPermissions,
} from "@/types";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "error" | "info" | "warning";
}

interface AppContextValue {
  isHydrated: boolean;
  currentUser: User | null;
  users: User[];
  contacts: Contact[];
  auditLogs: AuditLog[];
  settings: AppSettings;
  permissions: UserPermissions;
  accessibleContacts: Contact[];
  accessibleUsers: User[];
  accessibleAuditLogs: AuditLog[];
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  toasts: ToastItem[];
  showToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
  loginWithCredentials: (
    identifier: string,
    code: string
  ) => { ok: boolean; error?: string; user?: User };
  loginAsDemoUser: (userId: string) => { ok: boolean; error?: string };
  logout: () => void;
  createContact: (
    data: Omit<
      Contact,
      "id" | "genderGroup" | "addedBy" | "addedByName" | "createdAt" | "updatedAt" | "status"
    >
  ) => Contact;
  updateContact: (id: string, data: Partial<Contact>) => Contact | null;
  toggleContactStatus: (id: string) => Contact | null;
  deleteContact: (id: string) => boolean;
  importContactsBulk: (
    records: Array<{
      name: string;
      phone: string;
      email: string;
      zipCode: string;
      city: string;
      state: string;
      occupation: string;
    }>
  ) => Contact[];
  recordCsvExport: (count: number, filename: string) => void;
  createUser: (
    data: Omit<User, "id" | "demoCode" | "createdAt" | "updatedAt">
  ) => User;
  updateUser: (id: string, data: Partial<User>) => User | null;
  toggleUserStatus: (id: string) => User | null;
  updateSettings: (next: Partial<AppSettings>) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [globalSearch, setGlobalSearch] = useState("");
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    queueMicrotask(() => {
      initializeStorageIfNeeded();
      setUsers(getStoredUsers());
      setContacts(getStoredContacts());
      setAuditLogs(getStoredAuditLogs());
      setSession(getStoredSession());
      setSettings(getStoredSettings());
      setIsHydrated(true);
    });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = generateId("toast");
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const appendAuditLog = useCallback(
    (
      actor: User,
      action: AuditAction,
      entityType: AuditEntityType,
      entityId: string,
      description: string
    ) => {
      const entry: AuditLog = {
        id: generateId("aud"),
        userId: actor.id,
        userName: actor.name,
        userRole: actor.role,
        genderGroup: actor.role === "system_admin" ? undefined : actor.genderGroup,
        action,
        entityType,
        entityId,
        description,
        timestamp: new Date().toISOString(),
      };
      setAuditLogs((prev) => {
        const next = [entry, ...prev];
        saveStoredAuditLogs(next);
        return next;
      });
    },
    []
  );

  const currentUser = useMemo(
    () => getCurrentUser(users, session),
    [users, session]
  );

  const permissions = useMemo(
    () => getUserPermissions(currentUser),
    [currentUser]
  );

  const accessibleContacts = useMemo(
    () => getAccessibleContacts(currentUser, contacts),
    [currentUser, contacts]
  );

  const accessibleUsers = useMemo(
    () => getAccessibleUsers(currentUser, users),
    [currentUser, users]
  );

  const accessibleAuditLogs = useMemo(
    () => getAccessibleAuditLogs(currentUser, auditLogs, users),
    [currentUser, auditLogs, users]
  );

  const loginWithCredentials = useCallback(
    (identifier: string, code: string) => {
      const trimmed = identifier.trim().toLowerCase();
      const normalizedPhone = normalizeUSPhone(identifier);
      const found = users.find(
        (u) =>
          u.email.toLowerCase() === trimmed ||
          (normalizedPhone && u.phone === normalizedPhone)
      );

      if (!found) {
        return { ok: false, error: "No account matches that email or phone number." };
      }
      if (found.status !== "Active") {
        return { ok: false, error: "This account is currently deactivated. Contact an administrator." };
      }
      if (
        code.trim().toUpperCase() !== found.demoCode.toUpperCase() &&
        code.trim() !== "DEMO2026"
      ) {
        return {
          ok: false,
          error: `Invalid demo code. Use ${found.demoCode} or DEMO2026.`,
        };
      }

      const nextSession: Session = {
        userId: found.id,
        loggedInAt: new Date().toISOString(),
      };
      setSession(nextSession);
      saveStoredSession(nextSession);
      appendAuditLog(
        found,
        "LOGIN",
        "auth",
        found.id,
        `${found.name} signed in as ${formatRoleLabel(found.role)}${
          found.role === "system_admin" ? "" : ` (${found.genderGroup} Group)`
        }`
      );
      return { ok: true, user: found };
    },
    [users, appendAuditLog]
  );

  const loginAsDemoUser = useCallback(
    (userId: string) => {
      const found = users.find((u) => u.id === userId);
      if (!found) {
        return { ok: false, error: "Demo account not found." };
      }
      if (found.status !== "Active") {
        return { ok: false, error: "This demo account is deactivated." };
      }
      const nextSession: Session = {
        userId: found.id,
        loggedInAt: new Date().toISOString(),
      };
      setSession(nextSession);
      saveStoredSession(nextSession);
      appendAuditLog(
        found,
        "LOGIN",
        "auth",
        found.id,
        `${found.name} signed in via Demo Switcher as ${formatRoleLabel(found.role)}${
          found.role === "system_admin" ? "" : ` (${found.genderGroup} Group)`
        }`
      );
      showToast({
        title: `Signed in as ${found.name}`,
        description: `${formatRoleLabel(found.role)}${
          found.role === "system_admin" ? "" : ` · ${found.genderGroup} Group`
        }`,
        variant: "info",
      });
      return { ok: true };
    },
    [users, appendAuditLog, showToast]
  );

  const logout = useCallback(() => {
    if (currentUser) {
      appendAuditLog(
        currentUser,
        "LOGOUT",
        "auth",
        currentUser.id,
        `${currentUser.name} signed out`
      );
    }
    setSession(null);
    saveStoredSession(null);
    setGlobalSearch("");
  }, [currentUser, appendAuditLog]);

  const createContact = useCallback(
    (
      data: Omit<
        Contact,
        | "id"
        | "genderGroup"
        | "addedBy"
        | "addedByName"
        | "createdAt"
        | "updatedAt"
        | "status"
      >
    ) => {
      if (!currentUser) {
        throw new Error("No authenticated user");
      }
      const now = new Date().toISOString();
      const normalized = normalizeUSPhone(data.phone) ?? data.phone;
      const newContact: Contact = {
        ...data,
        phone: normalized,
        id: generateId("cnt"),
        genderGroup: currentUser.genderGroup,
        addedBy: currentUser.id,
        addedByName: currentUser.name,
        createdAt: now,
        updatedAt: now,
        status: "Active",
      };
      setContacts((prev) => {
        const next = [newContact, ...prev];
        saveStoredContacts(next);
        return next;
      });
      appendAuditLog(
        currentUser,
        "CONTACT_CREATED",
        "contact",
        newContact.id,
        `Added contact ${newContact.name} (${newContact.city}, ${newContact.state} · ${newContact.zipCode})`
      );
      showToast({
        title: "Contact added",
        description: `${newContact.name} saved to ${newContact.city}, ${newContact.state}.`,
        variant: "success",
      });
      return newContact;
    },
    [currentUser, appendAuditLog, showToast]
  );

  const updateContact = useCallback(
    (id: string, data: Partial<Contact>) => {
      if (!currentUser) return null;
      let updated: Contact | null = null;
      setContacts((prev) => {
        const next = prev.map((c) => {
          if (c.id !== id) return c;
          const phone = data.phone
            ? normalizeUSPhone(data.phone) ?? data.phone
            : c.phone;
          updated = {
            ...c,
            ...data,
            phone,
            genderGroup: c.genderGroup,
            updatedAt: new Date().toISOString(),
          };
          return updated;
        });
        saveStoredContacts(next);
        return next;
      });
      if (updated) {
        const target = updated as Contact;
        appendAuditLog(
          currentUser,
          "CONTACT_UPDATED",
          "contact",
          target.id,
          `Updated contact ${target.name} (${target.city}, ${target.state})`
        );
        showToast({
          title: "Contact updated",
          description: `Changes to ${target.name} have been saved.`,
          variant: "success",
        });
      }
      return updated;
    },
    [currentUser, appendAuditLog, showToast]
  );

  const toggleContactStatus = useCallback(
    (id: string) => {
      if (!currentUser) return null;
      let updated: Contact | null = null;
      setContacts((prev) => {
        const next = prev.map((c) => {
          if (c.id !== id) return c;
          const nextStatus = c.status === "Active" ? "Inactive" : "Active";
          updated = {
            ...c,
            status: nextStatus,
            updatedAt: new Date().toISOString(),
          };
          return updated;
        });
        saveStoredContacts(next);
        return next;
      });
      if (updated) {
        const target = updated as Contact;
        const isDeactivating = target.status === "Inactive";
        appendAuditLog(
          currentUser,
          isDeactivating ? "CONTACT_DEACTIVATED" : "CONTACT_REACTIVATED",
          "contact",
          target.id,
          `${isDeactivating ? "Deactivated" : "Reactivated"} contact ${target.name}`
        );
        showToast({
          title: isDeactivating ? "Contact deactivated" : "Contact reactivated",
          description: `${target.name} is now ${target.status}.`,
          variant: isDeactivating ? "warning" : "success",
        });
      }
      return updated;
    },
    [currentUser, appendAuditLog, showToast]
  );

  const deleteContact = useCallback(
    (id: string) => {
      if (!currentUser) return false;
      const target = contacts.find((c) => c.id === id);
      if (!target) return false;
      setContacts((prev) => {
        const next = prev.filter((c) => c.id !== id);
        saveStoredContacts(next);
        return next;
      });
      appendAuditLog(
        currentUser,
        "CONTACT_DELETED",
        "contact",
        id,
        `Permanently deleted contact ${target.name} (${target.phone})`
      );
      showToast({
        title: "Contact deleted",
        description: `${target.name} was permanently removed.`,
        variant: "warning",
      });
      return true;
    },
    [currentUser, contacts, appendAuditLog, showToast]
  );

  const importContactsBulk = useCallback(
    (
      records: Array<{
        name: string;
        phone: string;
        email: string;
        zipCode: string;
        city: string;
        state: string;
        occupation: string;
      }>
    ) => {
      if (!currentUser) return [];
      const now = new Date().toISOString();
      const created: Contact[] = records.map((r) => ({
        id: generateId("cnt"),
        name: r.name,
        phone: normalizeUSPhone(r.phone) ?? r.phone,
        email: r.email,
        zipCode: r.zipCode,
        city: r.city,
        state: r.state,
        occupation: r.occupation,
        genderGroup: currentUser.genderGroup,
        addedBy: currentUser.id,
        addedByName: currentUser.name,
        createdAt: now,
        updatedAt: now,
        status: "Active",
      }));

      setContacts((prev) => {
        const next = [...created, ...prev];
        saveStoredContacts(next);
        return next;
      });

      appendAuditLog(
        currentUser,
        "CSV_IMPORTED",
        "csv",
        generateId("csv"),
        `Imported ${created.length} contact${created.length === 1 ? "" : "s"} via CSV (${currentUser.genderGroup} Group)`
      );

      showToast({
        title: "CSV import completed",
        description: `${created.length} contact${created.length === 1 ? "" : "s"} added to your directory.`,
        variant: "success",
      });

      return created;
    },
    [currentUser, appendAuditLog, showToast]
  );

  const recordCsvExport = useCallback(
    (count: number, filename: string) => {
      if (!currentUser) return;
      appendAuditLog(
        currentUser,
        "CSV_EXPORTED",
        "csv",
        generateId("exp"),
        `Exported ${count} contact${count === 1 ? "" : "s"} to ${filename}`
      );
      showToast({
        title: "CSV exported",
        description: `Downloaded ${count} contact${count === 1 ? "" : "s"} as ${filename}.`,
        variant: "success",
      });
    },
    [currentUser, appendAuditLog, showToast]
  );

  const createUser = useCallback(
    (data: Omit<User, "id" | "demoCode" | "createdAt" | "updatedAt">) => {
      if (!currentUser) throw new Error("No authenticated user");
      const now = new Date().toISOString();
      const newUser: User = {
        ...data,
        phone: normalizeUSPhone(data.phone) ?? data.phone,
        id: generateId("usr"),
        demoCode: data.role === "system_admin" ? "ADMIN2026" : "DEMO2026",
        createdAt: now,
        updatedAt: now,
      };
      setUsers((prev) => {
        const next = [newUser, ...prev];
        saveStoredUsers(next);
        return next;
      });
      appendAuditLog(
        currentUser,
        "USER_CREATED",
        "user",
        newUser.id,
        `Created ${formatRoleLabel(newUser.role)} account for ${newUser.name} (${newUser.genderGroup} Group)`
      );
      showToast({
        title: "User created",
        description: `${newUser.name} added as ${formatRoleLabel(newUser.role)}.`,
        variant: "success",
      });
      return newUser;
    },
    [currentUser, appendAuditLog, showToast]
  );

  const updateUser = useCallback(
    (id: string, data: Partial<User>) => {
      if (!currentUser) return null;
      let updated: User | null = null;
      setUsers((prev) => {
        const next = prev.map((u) => {
          if (u.id !== id) return u;
          const phone = data.phone
            ? normalizeUSPhone(data.phone) ?? data.phone
            : u.phone;
          updated = {
            ...u,
            ...data,
            phone,
            updatedAt: new Date().toISOString(),
          };
          return updated;
        });
        saveStoredUsers(next);
        return next;
      });
      if (updated) {
        const target = updated as User;
        appendAuditLog(
          currentUser,
          "USER_UPDATED",
          "user",
          target.id,
          `Updated user ${target.name} (${formatRoleLabel(target.role)})`
        );
        showToast({
          title: "User updated",
          description: `Saved changes for ${target.name}.`,
          variant: "success",
        });
      }
      return updated;
    },
    [currentUser, appendAuditLog, showToast]
  );

  const toggleUserStatus = useCallback(
    (id: string) => {
      if (!currentUser) return null;
      let updated: User | null = null;
      setUsers((prev) => {
        const next = prev.map((u) => {
          if (u.id !== id) return u;
          const nextStatus = u.status === "Active" ? "Inactive" : "Active";
          updated = {
            ...u,
            status: nextStatus,
            updatedAt: new Date().toISOString(),
          };
          return updated;
        });
        saveStoredUsers(next);
        return next;
      });
      if (updated) {
        const target = updated as User;
        const isDeactivating = target.status === "Inactive";
        appendAuditLog(
          currentUser,
          isDeactivating ? "USER_DEACTIVATED" : "USER_REACTIVATED",
          "user",
          target.id,
          `${isDeactivating ? "Deactivated" : "Reactivated"} user ${target.name}`
        );
        showToast({
          title: isDeactivating ? "User deactivated" : "User reactivated",
          description: `${target.name} is now ${target.status}.`,
          variant: isDeactivating ? "warning" : "success",
        });
      }
      return updated;
    },
    [currentUser, appendAuditLog, showToast]
  );

  const updateSettings = useCallback(
    (next: Partial<AppSettings>) => {
      setSettings((prev) => {
        const merged = { ...prev, ...next };
        saveStoredSettings(merged);
        return merged;
      });
      showToast({
        title: "Settings saved",
        description: "Application preferences updated.",
        variant: "success",
      });
    },
    [showToast]
  );

  const resetDemoData = useCallback(() => {
    const restored = resetAllDemoData();
    setUsers(restored.users);
    setContacts(restored.contacts);
    setAuditLogs(restored.auditLogs);
    setSettings(restored.settings);
    if (currentUser) {
      const stillExists = restored.users.find((u) => u.id === currentUser.id);
      if (!stillExists) {
        setSession(null);
        saveStoredSession(null);
      } else {
        appendAuditLog(
          currentUser,
          "DEMO_DATA_RESET",
          "system",
          "demo",
          `${currentUser.name} reset demo data to initial seed state`
        );
      }
    }
    showToast({
      title: "Demo data reset",
      description: "All contacts, users, and logs have been restored.",
      variant: "info",
    });
  }, [currentUser, appendAuditLog, showToast]);

  const value: AppContextValue = {
    isHydrated,
    currentUser,
    users,
    contacts,
    auditLogs,
    settings,
    permissions,
    accessibleContacts,
    accessibleUsers,
    accessibleAuditLogs,
    globalSearch,
    setGlobalSearch,
    toasts,
    showToast,
    dismissToast,
    loginWithCredentials,
    loginAsDemoUser,
    logout,
    createContact,
    updateContact,
    toggleContactStatus,
    deleteContact,
    importContactsBulk,
    recordCsvExport,
    createUser,
    updateUser,
    toggleUserStatus,
    updateSettings,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
