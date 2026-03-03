import { Router, Request, Response } from 'express';
import type { QueryResult } from 'pg';
import pool from '../db/connection.js';
import objectTypeRegistry from '../services/objectTypeRegistry.js';

const router = Router();

// ─── DB row shapes ────────────────────────────────────────────────────────────

interface EventRow {
  id: string; name: string; location: string | null;
  date: string | null; layout_state: Record<string, unknown>;
}
interface RoleRow {
  id: string; event_id: string; name: string;
  tools: string[]; assigned_users: string[];
}
interface PermRow {
  id: string; role_id: string;
  allowed_actions: string[]; hidden_fields: string[];
}
interface ObjectRow {
  id: string; event_id: string; type: string;
  position_x: number; position_y: number; position_z: number;
  status: string; assigned_role_id: string | null;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function fetchEvent(eventId: string) {
  const eventResult: QueryResult<EventRow> = await pool.query(
    'SELECT * FROM esm_events WHERE id = $1',
    [eventId]
  );
  if (eventResult.rows.length === 0) return null;
  const event = eventResult.rows[0];

  const rolesResult: QueryResult<RoleRow> = await pool.query(
    'SELECT * FROM esm_roles WHERE event_id = $1 ORDER BY created_at',
    [eventId]
  );

  const roles = await Promise.all(
    rolesResult.rows.map(async (role: RoleRow) => {
      const permResult: QueryResult<PermRow> = await pool.query(
        'SELECT * FROM esm_permissions WHERE role_id = $1',
        [role.id]
      );
      return {
        id: role.id,
        name: role.name,
        tools: role.tools,
        assignedUsers: role.assigned_users,
        permissions: permResult.rows.map((p: PermRow) => ({
          id: p.id,
          roleId: p.role_id,
          allowedActions: p.allowed_actions,
          hiddenFields: p.hidden_fields,
        })),
      };
    })
  );

  const objectsResult: QueryResult<ObjectRow> = await pool.query(
    'SELECT * FROM esm_objects WHERE event_id = $1 ORDER BY created_at',
    [eventId]
  );

  const objects = objectsResult.rows.map((o: ObjectRow) => ({
    id: o.id,
    type: o.type,
    position: { x: o.position_x, y: o.position_y, z: o.position_z },
    status: o.status,
    assignedRoleId: o.assigned_role_id,
  }));

  return {
    id: event.id,
    name: event.name,
    location: event.location,
    date: event.date,
    layoutState: event.layout_state,
    roles,
    objects,
  };
}

// ─── GET /event/types ─────────────────────────────────────────────────────────

router.get('/types', (_req: Request, res: Response) => {
  res.json({ types: objectTypeRegistry.listTypes() });
});

// ─── POST /event ──────────────────────────────────────────────────────────────

router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, location, date, layoutState } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });

    const result: QueryResult<EventRow> = await pool.query(
      `INSERT INTO esm_events (name, location, date, layout_state)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, location ?? null, date ?? null, layoutState ?? {}]
    );

    const event = result.rows[0];
    res.status(201).json({
      id: event.id,
      name: event.name,
      location: event.location,
      date: event.date,
      layoutState: event.layout_state,
      roles: [],
      objects: [],
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ─── GET /event/:id ───────────────────────────────────────────────────────────

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const event = await fetchEvent(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    res.json(event);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ─── PATCH /event/:id ─────────────────────────────────────────────────────────

router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, location, date, layoutState } = req.body;

    const existing = await pool.query('SELECT id FROM esm_events WHERE id = $1', [id]);
    if (existing.rows.length === 0) return res.status(404).json({ error: 'Event not found' });

    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (name !== undefined)        { fields.push(`name = $${idx++}`);         values.push(name); }
    if (location !== undefined)    { fields.push(`location = $${idx++}`);     values.push(location); }
    if (date !== undefined)        { fields.push(`date = $${idx++}`);         values.push(date); }
    if (layoutState !== undefined) { fields.push(`layout_state = $${idx++}`); values.push(layoutState); }

    if (fields.length === 0) return res.status(400).json({ error: 'No fields to update' });

    values.push(id);
    await pool.query(`UPDATE esm_events SET ${fields.join(', ')} WHERE id = $${idx}`, values);

    res.json(await fetchEvent(id));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ─── POST /event/:id/roles ────────────────────────────────────────────────────

router.post('/:id/roles', async (req: Request, res: Response) => {
  try {
    const { id: eventId } = req.params;
    const { name, tools = [], assignedUsers = [], permissions = [] } = req.body;

    if (!name) return res.status(400).json({ error: 'name is required' });

    const eventCheck = await pool.query('SELECT id FROM esm_events WHERE id = $1', [eventId]);
    if (eventCheck.rows.length === 0) return res.status(404).json({ error: 'Event not found' });

    const roleResult: QueryResult<RoleRow> = await pool.query(
      `INSERT INTO esm_roles (event_id, name, tools, assigned_users)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [eventId, name, JSON.stringify(tools), JSON.stringify(assignedUsers)]
    );
    const role = roleResult.rows[0];

    const insertedPermissions = [];
    for (const perm of permissions) {
      const permResult: QueryResult<PermRow> = await pool.query(
        `INSERT INTO esm_permissions (role_id, allowed_actions, hidden_fields)
         VALUES ($1, $2, $3) RETURNING *`,
        [role.id, JSON.stringify(perm.allowedActions ?? []), JSON.stringify(perm.hiddenFields ?? [])]
      );
      const p = permResult.rows[0];
      insertedPermissions.push({
        id: p.id,
        roleId: p.role_id,
        allowedActions: p.allowed_actions,
        hiddenFields: p.hidden_fields,
      });
    }

    res.status(201).json({
      id: role.id,
      name: role.name,
      tools: role.tools,
      assignedUsers: role.assigned_users,
      permissions: insertedPermissions,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// ─── POST /event/:id/objects ──────────────────────────────────────────────────

router.post('/:id/objects', async (req: Request, res: Response) => {
  try {
    const { id: eventId } = req.params;
    const { type, position = { x: 0, y: 0, z: 0 }, status = 'pending', assignedRoleId = null } = req.body;

    if (!type) return res.status(400).json({ error: 'type is required' });

    // Registry-driven validation — no hardcoded type list
    const typeDef = objectTypeRegistry.getType(type);
    if (!typeDef) {
      const known = objectTypeRegistry.listTypes().map((t) => t.key).join(', ');
      return res.status(400).json({
        error: `Unknown object type "${type}". Registered types: ${known}`,
      });
    }

    const eventCheck = await pool.query('SELECT id FROM esm_events WHERE id = $1', [eventId]);
    if (eventCheck.rows.length === 0) return res.status(404).json({ error: 'Event not found' });

    const result: QueryResult<ObjectRow> = await pool.query(
      `INSERT INTO esm_objects (event_id, type, position_x, position_y, position_z, status, assigned_role_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [eventId, type, position.x ?? 0, position.y ?? 0, position.z ?? 0, status, assignedRoleId]
    );

    const obj = result.rows[0];
    res.status(201).json({
      id: obj.id,
      type: obj.type,
      // Capabilities surface the type definition to the caller without changing the object shape
      capabilities: typeDef.capabilities,
      position: { x: obj.position_x, y: obj.position_y, z: obj.position_z },
      status: obj.status,
      assignedRoleId: obj.assigned_role_id,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
