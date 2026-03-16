// ─── Permission ──────────────────────────────────────────────────────────────

export interface Permission {
  id: string;
  roleId: string;
  allowedActions: string[];
  hiddenFields: string[];
}

// ─── Role ─────────────────────────────────────────────────────────────────────

export interface Role {
  id: string;
  name: string;
  permissions: Permission[];
  tools: string[];
  assignedUsers: string[];
}

// ─── Object ───────────────────────────────────────────────────────────────────

// Open string — runtime types are defined in objectTypeRegistry
export type ObjectType = string;
export type ObjectStatus = 'ready' | 'issue' | 'pending';

export interface ObjectTypeDefinition {
  key: string;                          // unique type identifier
  displayName: string;
  category: string;
  defaultStatus: ObjectStatus;
  allowedRoles: string[];               // role keys that may interact
  capabilities: string[];               // e.g. ['serve_drinks', 'manage_tab']
  icon?: string;                        // icon identifier for UI
  defaultConfig?: Record<string, any>;  // optional runtime config seed
}

export interface ESMObject {
  id: string;
  type: ObjectType;
  position: { x: number; y: number; z: number };
  status: ObjectStatus;
  assignedRoleId: string | null;
}

// ─── Event ────────────────────────────────────────────────────────────────────

export interface ESMEvent {
  id: string;
  name: string;
  location: string | null;
  date: string | null;
  roles: Role[];
  objects: ESMObject[];
  layoutState: Record<string, unknown>;
}
