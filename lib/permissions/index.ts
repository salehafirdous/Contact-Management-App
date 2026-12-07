import { formatRoleLabel } from "@/lib/utils/format";
import {
  AuditLog,
  Contact,
  Role,
  Session,
  User,
  UserPermissions,
} from "@/types";

const EMPTY_PERMISSIONS: UserPermissions = {
  canViewDashboard: false,
  canViewContacts: false,
  canCreateContacts: false,
  canEditContacts: false,
  canDeactivateContacts: false,
  canDeleteContacts: false,
  canImportContacts: false,
  canExportContacts: false,
  canManageUsers: false,
  canViewAuditLogs: false,
  canResetDemoData: false,
  canManageSettings: false,
  creatableRoles: [],
};

export function getCurrentUser(
  users: User[],
  session: Session | null
): User | null {
  if (!session) return null;
  const found = users.find((u) => u.id === session.userId);
  if (!found || found.status !== "Active") return null;
  return found;
}

export function getUserPermissions(user: User | null): UserPermissions {
  if (!user || user.status !== "Active") {
    return EMPTY_PERMISSIONS;
  }

  switch (user.role) {
    case "country_nigran":
      return {
        canViewDashboard: true,
        canViewContacts: true,
        canCreateContacts: true,
        canEditContacts: true,
        canDeactivateContacts: true,
        canDeleteContacts: true,
        canImportContacts: true,
        canExportContacts: true,
        canManageUsers: true,
        canViewAuditLogs: true,
        canResetDemoData: true,
        canManageSettings: true,
        creatableRoles: ["state_nigran", "city_nigran", "zip_nigran"],
      };
    case "state_nigran":
      return {
        canViewDashboard: true,
        canViewContacts: true,
        canCreateContacts: true,
        canEditContacts: true,
        canDeactivateContacts: true,
        canDeleteContacts: false,
        canImportContacts: true,
        canExportContacts: true,
        canManageUsers: true,
        canViewAuditLogs: true,
        canResetDemoData: true,
        canManageSettings: true,
        creatableRoles: ["city_nigran", "zip_nigran"],
      };
    case "city_nigran":
      return {
        canViewDashboard: true,
        canViewContacts: true,
        canCreateContacts: true,
        canEditContacts: true,
        canDeactivateContacts: true,
        canDeleteContacts: false,
        canImportContacts: true,
        canExportContacts: true,
        canManageUsers: true,
        canViewAuditLogs: true,
        canResetDemoData: true,
        canManageSettings: true,
        creatableRoles: ["zip_nigran"],
      };
    case "zip_nigran":
      return {
        canViewDashboard: true,
        canViewContacts: true,
        canCreateContacts: true,
        canEditContacts: true,
        canDeactivateContacts: true,
        canDeleteContacts: false,
        canImportContacts: false,
        canExportContacts: false,
        canManageUsers: false,
        canViewAuditLogs: false,
        canResetDemoData: false,
        canManageSettings: true,
        creatableRoles: [],
      };
    case "system_admin":
      return {
        canViewDashboard: true,
        canViewContacts: false,
        canCreateContacts: false,
        canEditContacts: false,
        canDeleteContacts: false,
        canDeactivateContacts: false,
        canImportContacts: false,
        canExportContacts: false,
        canManageUsers: true,
        canViewAuditLogs: true,
        canResetDemoData: true,
        canManageSettings: true,
        creatableRoles: [
          "country_nigran",
          "state_nigran",
          "city_nigran",
          "zip_nigran",
          "system_admin",
        ],
      };
    default:
      return EMPTY_PERMISSIONS;
  }
}

export function canAccessContact(user: User | null, contact: Contact): boolean {
  if (!user || user.status !== "Active") return false;
  if (user.role === "system_admin") return false;

  // Strict gender isolation rule
  if (contact.genderGroup !== user.genderGroup) return false;

  switch (user.role) {
    case "country_nigran":
      return true;
    case "state_nigran":
      return Boolean(
        user.state &&
          contact.state.toLowerCase() === user.state.toLowerCase()
      );
    case "city_nigran":
      return Boolean(
        user.state &&
          user.city &&
          contact.state.toLowerCase() === user.state.toLowerCase() &&
          contact.city.toLowerCase() === user.city.toLowerCase()
      );
    case "zip_nigran":
      return user.assignedZipCodes.includes(contact.zipCode);
    default:
      return false;
  }
}

export function canEditContact(user: User | null, contact: Contact): boolean {
  const perms = getUserPermissions(user);
  return perms.canEditContacts && canAccessContact(user, contact);
}

export function canAccessZipCode(user: User | null, zipCode: string, city: string, state: string): boolean {
  if (!user || user.status !== "Active") return false;
  if (user.role === "system_admin") return false;

  switch (user.role) {
    case "country_nigran":
      return true;
    case "state_nigran":
      return Boolean(user.state && state.toLowerCase() === user.state.toLowerCase());
    case "city_nigran":
      return Boolean(
        user.state &&
          user.city &&
          state.toLowerCase() === user.state.toLowerCase() &&
          city.toLowerCase() === user.city.toLowerCase()
      );
    case "zip_nigran":
      return user.assignedZipCodes.includes(zipCode);
    default:
      return false;
  }
}

const ROLE_RANK: Record<Role, number> = {
  system_admin: 5,
  country_nigran: 4,
  state_nigran: 3,
  city_nigran: 2,
  zip_nigran: 1,
};

export function canManageUser(actor: User | null, target: User): boolean {
  if (!actor || actor.status !== "Active") return false;
  if (actor.id === target.id) return false;

  if (actor.role === "system_admin") {
    return true;
  }

  // Hierarchy & gender isolation
  if (target.genderGroup !== actor.genderGroup) return false;
  if (ROLE_RANK[target.role] >= ROLE_RANK[actor.role]) return false;

  switch (actor.role) {
    case "country_nigran":
      return true;
    case "state_nigran":
      return Boolean(
        actor.state &&
          target.state &&
          target.state.toLowerCase() === actor.state.toLowerCase()
      );
    case "city_nigran":
      return Boolean(
        actor.state &&
          actor.city &&
          target.state?.toLowerCase() === actor.state.toLowerCase() &&
          target.city?.toLowerCase() === actor.city.toLowerCase()
      );
    default:
      return false;
  }
}

export function getAccessibleContacts(
  user: User | null,
  contacts: Contact[]
): Contact[] {
  if (!user) return [];
  return contacts.filter((c) => canAccessContact(user, c));
}

export function getAccessibleUsers(actor: User | null, users: User[]): User[] {
  if (!actor) return [];
  if (actor.role === "system_admin") return users;
  if (actor.role === "zip_nigran") return [];
  return users.filter((u) => canManageUser(actor, u));
}

export function getAccessibleAuditLogs(
  actor: User | null,
  logs: AuditLog[],
  users: User[]
): AuditLog[] {
  if (!actor) return [];
  const perms = getUserPermissions(actor);
  if (!perms.canViewAuditLogs) return [];

  if (actor.role === "system_admin") {
    return logs;
  }

  // Country, State, City Nigrans see audit logs within their gender group & scope
  const userMap = new Map(users.map((u) => [u.id, u]));

  return logs.filter((log) => {
    if (log.genderGroup && log.genderGroup !== actor.genderGroup) {
      return false;
    }
    if (!log.genderGroup && log.userRole === "system_admin") {
      return false;
    }
    if (actor.role === "country_nigran") {
      return true;
    }
    const logUser = userMap.get(log.userId);
    if (!logUser) return log.userId === actor.id;
    if (logUser.id === actor.id) return true;
    if (actor.role === "state_nigran") {
      return logUser.state?.toLowerCase() === actor.state?.toLowerCase();
    }
    if (actor.role === "city_nigran") {
      return (
        logUser.state?.toLowerCase() === actor.state?.toLowerCase() &&
        logUser.city?.toLowerCase() === actor.city?.toLowerCase()
      );
    }
    return false;
  });
}

export function getUserLocationLabel(user: User): string {
  switch (user.role) {
    case "country_nigran":
      return "USA (Nationwide)";
    case "state_nigran":
      return user.state || "State";
    case "city_nigran":
      return user.city ? `${user.city}, ${user.state ?? ""}`.replace(/,\s*$/, "") : user.state || "City";
    case "zip_nigran":
      return user.assignedZipCodes.length > 0
        ? `ZIP ${user.assignedZipCodes.join(", ")}`
        : user.city || "Assigned ZIPs";
    case "system_admin":
      return "Platform Administration";
    default:
      return "";
  }
}

export function getUserScopeSummary(user: User): string {
  if (user.role === "system_admin") {
    return "Platform · System Admin";
  }
  const loc =
    user.role === "country_nigran"
      ? "USA"
      : user.role === "state_nigran"
      ? user.state || "State"
      : user.role === "city_nigran"
      ? user.city || "City"
      : user.assignedZipCodes.length > 0
      ? `ZIP ${user.assignedZipCodes.slice(0, 2).join(", ")}${
          user.assignedZipCodes.length > 2 ? "…" : ""
        }`
      : "ZIP";

  return `${loc} · ${formatRoleLabel(user.role)} · ${user.genderGroup} Group`;
}
