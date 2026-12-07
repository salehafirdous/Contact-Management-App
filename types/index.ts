export type Role =
  | "country_nigran"
  | "state_nigran"
  | "city_nigran"
  | "zip_nigran"
  | "system_admin";

export type GenderGroup = "Male" | "Female";

export type EntityStatus = "Active" | "Inactive";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  genderGroup: GenderGroup;
  role: Role;
  state?: string;
  city?: string;
  assignedZipCodes: string[];
  status: EntityStatus;
  demoCode: string;
  createdAt: string;
  updatedAt: string;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  email: string;
  zipCode: string;
  city: string;
  state: string;
  occupation: string;
  genderGroup: GenderGroup;
  addedBy: string;
  addedByName?: string;
  createdAt: string;
  updatedAt: string;
  status: EntityStatus;
}

export type AuditAction =
  | "LOGIN"
  | "LOGOUT"
  | "CONTACT_CREATED"
  | "CONTACT_UPDATED"
  | "CONTACT_DEACTIVATED"
  | "CONTACT_REACTIVATED"
  | "CONTACT_DELETED"
  | "USER_CREATED"
  | "USER_UPDATED"
  | "USER_DEACTIVATED"
  | "USER_REACTIVATED"
  | "CSV_IMPORTED"
  | "CSV_EXPORTED"
  | "DEMO_DATA_RESET";

export type AuditEntityType = "auth" | "contact" | "user" | "csv" | "system";

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: Role;
  genderGroup?: GenderGroup;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
  description: string;
  timestamp: string;
}

export interface Session {
  userId: string;
  loggedInAt: string;
}

export interface AppSettings {
  organizationName: string;
  demoModeEnabled: boolean;
  requireDuplicateConfirm: boolean;
  defaultPageSize: number;
}

export interface UserPermissions {
  canViewDashboard: boolean;
  canViewContacts: boolean;
  canCreateContacts: boolean;
  canEditContacts: boolean;
  canDeactivateContacts: boolean;
  canDeleteContacts: boolean;
  canImportContacts: boolean;
  canExportContacts: boolean;
  canManageUsers: boolean;
  canViewAuditLogs: boolean;
  canResetDemoData: boolean;
  canManageSettings: boolean;
  creatableRoles: Role[];
}
