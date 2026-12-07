import {
  DEFAULT_SETTINGS,
  SEED_AUDIT_LOGS,
  SEED_CONTACTS,
  SEED_USERS,
} from "@/lib/mock-data/seed";
import { AppSettings, AuditLog, Contact, Session, User } from "@/types";

export const STORAGE_KEYS = {
  USERS: "contacts-manager-users",
  CONTACTS: "contacts-manager-contacts",
  AUDIT: "contacts-manager-audit",
  SESSION: "contacts-manager-session",
  SETTINGS: "contacts-manager-settings",
} as const;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Failed to persist ${key} to localStorage:`, err);
  }
}

export function initializeStorageIfNeeded(): void {
  if (!isBrowser()) return;

  if (!window.localStorage.getItem(STORAGE_KEYS.USERS)) {
    safeWrite(STORAGE_KEYS.USERS, SEED_USERS);
  }
  if (!window.localStorage.getItem(STORAGE_KEYS.CONTACTS)) {
    safeWrite(STORAGE_KEYS.CONTACTS, SEED_CONTACTS);
  }
  if (!window.localStorage.getItem(STORAGE_KEYS.AUDIT)) {
    safeWrite(STORAGE_KEYS.AUDIT, SEED_AUDIT_LOGS);
  }
  if (!window.localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
    safeWrite(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  }
}

export function getStoredUsers(): User[] {
  if (!isBrowser()) return [];
  initializeStorageIfNeeded();
  const parsed = safeParse<User[]>(
    window.localStorage.getItem(STORAGE_KEYS.USERS),
    SEED_USERS
  );
  return Array.isArray(parsed) ? parsed : SEED_USERS;
}

export function saveStoredUsers(users: User[]): void {
  safeWrite(STORAGE_KEYS.USERS, users);
}

export function getStoredContacts(): Contact[] {
  if (!isBrowser()) return [];
  initializeStorageIfNeeded();
  const parsed = safeParse<Contact[]>(
    window.localStorage.getItem(STORAGE_KEYS.CONTACTS),
    SEED_CONTACTS
  );
  return Array.isArray(parsed) ? parsed : SEED_CONTACTS;
}

export function saveStoredContacts(contacts: Contact[]): void {
  safeWrite(STORAGE_KEYS.CONTACTS, contacts);
}

export function getStoredAuditLogs(): AuditLog[] {
  if (!isBrowser()) return [];
  initializeStorageIfNeeded();
  const parsed = safeParse<AuditLog[]>(
    window.localStorage.getItem(STORAGE_KEYS.AUDIT),
    SEED_AUDIT_LOGS
  );
  return Array.isArray(parsed) ? parsed : SEED_AUDIT_LOGS;
}

export function saveStoredAuditLogs(logs: AuditLog[]): void {
  safeWrite(STORAGE_KEYS.AUDIT, logs);
}

export function getStoredSession(): Session | null {
  if (!isBrowser()) return null;
  const raw = window.localStorage.getItem(STORAGE_KEYS.SESSION);
  if (!raw) return null;
  const parsed = safeParse<Session | null>(raw, null);
  return parsed && parsed.userId ? parsed : null;
}

export function saveStoredSession(session: Session | null): void {
  if (!isBrowser()) return;
  if (!session) {
    window.localStorage.removeItem(STORAGE_KEYS.SESSION);
  } else {
    safeWrite(STORAGE_KEYS.SESSION, session);
  }
}

export function getStoredSettings(): AppSettings {
  if (!isBrowser()) return DEFAULT_SETTINGS;
  initializeStorageIfNeeded();
  const parsed = safeParse<AppSettings>(
    window.localStorage.getItem(STORAGE_KEYS.SETTINGS),
    DEFAULT_SETTINGS
  );
  return { ...DEFAULT_SETTINGS, ...parsed };
}

export function saveStoredSettings(settings: AppSettings): void {
  safeWrite(STORAGE_KEYS.SETTINGS, settings);
}

export function resetAllDemoData(): {
  users: User[];
  contacts: Contact[];
  auditLogs: AuditLog[];
  settings: AppSettings;
} {
  if (isBrowser()) {
    safeWrite(STORAGE_KEYS.USERS, SEED_USERS);
    safeWrite(STORAGE_KEYS.CONTACTS, SEED_CONTACTS);
    safeWrite(STORAGE_KEYS.AUDIT, SEED_AUDIT_LOGS);
    safeWrite(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  }
  return {
    users: SEED_USERS,
    contacts: SEED_CONTACTS,
    auditLogs: SEED_AUDIT_LOGS,
    settings: DEFAULT_SETTINGS,
  };
}
