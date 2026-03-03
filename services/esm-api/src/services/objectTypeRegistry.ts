import { ObjectTypeDefinition, ObjectStatus } from '../models/types.js';

// ─── Registry ─────────────────────────────────────────────────────────────────
// In-memory for MVP. Designed so `store` can be swapped for a DB-backed loader
// without changing any consumer code (getType / registerType / listTypes are
// the only public surface).

const store = new Map<string, ObjectTypeDefinition>();

export function registerType(definition: ObjectTypeDefinition): void {
  store.set(definition.key, definition);
}

export function getType(key: string): ObjectTypeDefinition | undefined {
  return store.get(key);
}

export function listTypes(): ObjectTypeDefinition[] {
  return Array.from(store.values());
}

// ─── Seed (built-in types) ────────────────────────────────────────────────────

const seedTypes: ObjectTypeDefinition[] = [
  {
    key: 'bartenderStation',
    displayName: 'Bartender Station',
    category: 'beverage',
    defaultStatus: 'pending' as ObjectStatus,
    allowedRoles: ['bartender', 'manager'],
    capabilities: ['serve_drinks', 'manage_tab', 'void_order'],
    defaultConfig: { maxCapacity: 2 },
  },
  {
    key: 'vendorBooth',
    displayName: 'Vendor Booth',
    category: 'retail',
    defaultStatus: 'pending' as ObjectStatus,
    allowedRoles: ['vendor', 'manager'],
    capabilities: ['sell_items', 'process_payment', 'manage_inventory'],
    defaultConfig: { maxCapacity: 4 },
  },
  {
    key: 'ticketStation',
    displayName: 'Ticket Station',
    category: 'entry',
    defaultStatus: 'pending' as ObjectStatus,
    allowedRoles: ['ticketer', 'security', 'manager'],
    capabilities: ['scan_ticket', 'validate_entry', 'issue_wristband'],
    defaultConfig: { maxCapacity: 1 },
  },
];

for (const def of seedTypes) {
  registerType(def);
}

// ─── Default export (singleton access) ───────────────────────────────────────

const objectTypeRegistry = { getType, registerType, listTypes };
export default objectTypeRegistry;
