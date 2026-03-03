import { v4 as uuidv4 } from 'uuid';
import pool from '../db/connection.js';

export interface SpatialConfig {
  id: string;
  event_id: string;
  zones: ZoneData[];
  assets: AssetData[];
  created_at: Date;
  updated_at: Date;
}

export interface ZoneData {
  id: string;
  name: string;
  type: string;
  bounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    height: number;
  };
  assets: string[]; // Asset IDs
  permissions: string[]; // Permission IDs
  metadata?: any;
}

export interface AssetData {
  id: string;
  name: string;
  type: string;
  position: {
    x: number;
    y: number;
    z: number;
    rotation: number;
  };
  state: string;
  assignedRole?: string; // Role ID
  metadata?: any;
}

export interface RoleConfig {
  id: string;
  event_id: string;
  name: string;
  type: string;
  capabilities: string[];
  visibilityRules: {
    visibleZones: string[];
    visibleAssets: string[];
    cameraBounds?: {
      minX: number;
      maxX: number;
      minZ: number;
      maxZ: number;
      minZoom: number;
      maxZoom: number;
    };
    fogEnabled: boolean;
    greyedZones: string[];
  };
}

export class SpatialService {
  async getSpatialConfig(eventId: string, businessId: string): Promise<SpatialConfig | null> {
    // Verify event belongs to business
    const eventCheck = await pool.query(
      'SELECT id FROM events WHERE id = $1 AND business_id = $2',
      [eventId, businessId]
    );

    if (eventCheck.rows.length === 0) {
      return null;
    }

    const result = await pool.query(
      'SELECT * FROM spatial_configs WHERE event_id = $1',
      [eventId]
    );

    if (result.rows.length === 0) {
      // Return empty config if none exists
      return {
        id: uuidv4(),
        event_id: eventId,
        zones: [],
        assets: [],
        created_at: new Date(),
        updated_at: new Date(),
      };
    }

    const row = result.rows[0];
    return {
      id: row.id,
      event_id: row.event_id,
      zones: row.zones || [],
      assets: row.assets || [],
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }

  async updateSpatialConfig(
    eventId: string,
    businessId: string,
    config: Partial<SpatialConfig>
  ): Promise<SpatialConfig> {
    // Verify event belongs to business
    const eventCheck = await pool.query(
      'SELECT id FROM events WHERE id = $1 AND business_id = $2',
      [eventId, businessId]
    );

    if (eventCheck.rows.length === 0) {
      throw new Error('Event not found or access denied');
    }

    // Check if config exists
    const existing = await pool.query(
      'SELECT id FROM spatial_configs WHERE event_id = $1',
      [eventId]
    );

    if (existing.rows.length === 0) {
      // Create new config
      const id = uuidv4();
      await pool.query(
        `INSERT INTO spatial_configs (id, event_id, zones, assets, created_at, updated_at)
         VALUES ($1, $2, $3, $4, NOW(), NOW())`,
        [
          id,
          eventId,
          JSON.stringify(config.zones || []),
          JSON.stringify(config.assets || []),
        ]
      );

      return {
        id,
        event_id: eventId,
        zones: config.zones || [],
        assets: config.assets || [],
        created_at: new Date(),
        updated_at: new Date(),
      };
    } else {
      // Update existing config
      const id = existing.rows[0].id;
      await pool.query(
        `UPDATE spatial_configs
         SET zones = COALESCE($1, zones),
             assets = COALESCE($2, assets),
             updated_at = NOW()
         WHERE id = $3`,
        [
          config.zones ? JSON.stringify(config.zones) : null,
          config.assets ? JSON.stringify(config.assets) : null,
          id,
        ]
      );

      const updated = await pool.query('SELECT * FROM spatial_configs WHERE id = $1', [id]);
      const row = updated.rows[0];

      return {
        id: row.id,
        event_id: row.event_id,
        zones: row.zones || [],
        assets: row.assets || [],
        created_at: row.created_at,
        updated_at: row.updated_at,
      };
    }
  }

  async getRoleConfigs(eventId: string, businessId: string): Promise<RoleConfig[]> {
    // Verify event belongs to business
    const eventCheck = await pool.query(
      'SELECT id FROM events WHERE id = $1 AND business_id = $2',
      [eventId, businessId]
    );

    if (eventCheck.rows.length === 0) {
      return [];
    }

    const result = await pool.query(
      'SELECT * FROM role_configs WHERE event_id = $1',
      [eventId]
    );

    return result.rows.map((row) => ({
      id: row.id,
      event_id: row.event_id,
      name: row.name,
      type: row.type,
      capabilities: row.capabilities || [],
      visibilityRules: row.visibility_rules || {
        visibleZones: [],
        visibleAssets: [],
        fogEnabled: false,
        greyedZones: [],
      },
    }));
  }

  async updateRoleConfigs(
    eventId: string,
    businessId: string,
    roles: RoleConfig[]
  ): Promise<RoleConfig[]> {
    // Verify event belongs to business
    const eventCheck = await pool.query(
      'SELECT id FROM events WHERE id = $1 AND business_id = $2',
      [eventId, businessId]
    );

    if (eventCheck.rows.length === 0) {
      throw new Error('Event not found or access denied');
    }

    // Delete existing roles for this event
    await pool.query('DELETE FROM role_configs WHERE event_id = $1', [eventId]);

    // Insert new roles
    for (const role of roles) {
      await pool.query(
        `INSERT INTO role_configs (id, event_id, name, type, capabilities, visibility_rules)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          role.id || uuidv4(),
          eventId,
          role.name,
          role.type,
          JSON.stringify(role.capabilities),
          JSON.stringify(role.visibilityRules),
        ]
      );
    }

    return this.getRoleConfigs(eventId, businessId);
  }
}

export default new SpatialService();

