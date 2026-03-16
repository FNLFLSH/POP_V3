import pool from '../db/connection.js';
import { ObjectTypeDefinition, ObjectStatus } from '../models/types.js';

// ─── Registry ─────────────────────────────────────────────────────────────────
// Hybrid: in-memory cache backed by object_type_definitions table.
// On startup, loadFromDB() hydrates the cache from the DB.
// registerType() writes to both cache and DB so new types persist.
// Consumers use getType / listTypes — same API surface as before.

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

// ─── DB sync ──────────────────────────────────────────────────────────────────

interface TypeRow {
  key: string;
  display_name: string;
  category: string;
  default_status: ObjectStatus;
  capabilities: string[];
  allowed_roles: string[];
  icon: string | null;
  default_config: Record<string, unknown>;
}

export async function loadFromDB(): Promise<void> {
  try {
    const result = await pool.query<TypeRow>('SELECT * FROM object_type_definitions ORDER BY category, key');
    for (const row of result.rows) {
      store.set(row.key, {
        key: row.key,
        displayName: row.display_name,
        category: row.category,
        defaultStatus: row.default_status,
        capabilities: row.capabilities ?? [],
        allowedRoles: row.allowed_roles ?? [],
        icon: row.icon ?? undefined,
        defaultConfig: row.default_config ?? {},
      });
    }
    console.log(`[objectTypeRegistry] Loaded ${result.rows.length} types from DB`);
  } catch (err) {
    console.warn('[objectTypeRegistry] DB load failed — falling back to seeded defaults', err);
    seedDefaults();
  }
}

export async function persistType(definition: ObjectTypeDefinition): Promise<void> {
  await pool.query(
    `INSERT INTO object_type_definitions
       (key, display_name, category, default_status, capabilities, allowed_roles, icon, default_config)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (key) DO UPDATE SET
       display_name   = EXCLUDED.display_name,
       category       = EXCLUDED.category,
       default_status = EXCLUDED.default_status,
       capabilities   = EXCLUDED.capabilities,
       allowed_roles  = EXCLUDED.allowed_roles,
       icon           = EXCLUDED.icon,
       default_config = EXCLUDED.default_config`,
    [
      definition.key,
      definition.displayName,
      definition.category,
      definition.defaultStatus,
      JSON.stringify(definition.capabilities),
      JSON.stringify(definition.allowedRoles),
      definition.icon ?? null,
      JSON.stringify(definition.defaultConfig ?? {}),
    ]
  );
  registerType(definition);
}

// ─── Fallback seed (used if DB is unreachable at boot) ────────────────────────

function seedDefaults(): void {
  const defaults: ObjectTypeDefinition[] = [
    {
      key: 'studio_room',
      displayName: 'Studio Room',
      category: 'studio',
      defaultStatus: 'pending',
      allowedRoles: ['owner', 'manager', 'engineer', 'artist'],
      capabilities: ['book_session', 'assign_engineer', 'flag_issue', 'view_schedule'],
      defaultConfig: { maxCapacity: 4 },
    },
    {
      key: 'bar_station',
      displayName: 'Bar Station',
      category: 'beverage',
      defaultStatus: 'pending',
      allowedRoles: ['owner', 'manager', 'bartender'],
      capabilities: ['serve_drinks', 'manage_tab', 'void_order', 'view_sales'],
      defaultConfig: { maxCapacity: 2 },
    },
    {
      key: 'vendor_booth',
      displayName: 'Vendor Booth',
      category: 'retail',
      defaultStatus: 'pending',
      allowedRoles: ['owner', 'manager', 'vendor'],
      capabilities: ['sell_items', 'process_payment', 'manage_inventory', 'view_sales'],
      defaultConfig: { maxCapacity: 4 },
    },
    {
      key: 'ticket_station',
      displayName: 'Ticket Station',
      category: 'entry',
      defaultStatus: 'pending',
      allowedRoles: ['owner', 'manager', 'ticketer', 'security'],
      capabilities: ['scan_ticket', 'validate_entry', 'issue_wristband'],
      defaultConfig: { maxCapacity: 1 },
    },
    {
      key: 'stage',
      displayName: 'Stage',
      category: 'stage',
      defaultStatus: 'pending',
      allowedRoles: ['owner', 'manager', 'event_organizer'],
      capabilities: ['schedule_performance', 'manage_lineup', 'flag_issue'],
      defaultConfig: { maxCapacity: 500 },
    },
  ];
  for (const def of defaults) registerType(def);
}

// ─── Default export ───────────────────────────────────────────────────────────

const objectTypeRegistry = { getType, registerType, listTypes, loadFromDB, persistType };
export default objectTypeRegistry;
