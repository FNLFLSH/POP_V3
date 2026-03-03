import { z } from 'zod';

/**
 * MCP Tool Schema for POP Event Operating System
 * These tools map to existing API endpoints and database operations
 */

// ==================== EVENT MANAGEMENT ====================

export const createEventTool = {
  name: 'createEvent',
  description: 'Create a new event in the database. Call this as soon as you have title and start time. Returns event ID for subsequent operations.',
  input_schema: {
    type: 'object',
    properties: {
      title: {
        type: 'string',
        description: 'Event title/name',
      },
      description: {
        type: 'string',
        description: 'Event description',
      },
      location: {
        type: 'string',
        description: 'Venue or address',
      },
      start_time: {
        type: 'string',
        description: 'ISO 8601 datetime (e.g., 2024-02-15T20:00:00Z)',
      },
      end_time: {
        type: 'string',
        description: 'ISO 8601 datetime',
      },
      status: {
        type: 'string',
        enum: ['draft', 'live', 'ended'],
        description: 'Event status (default: draft)',
      },
      metadata: {
        type: 'object',
        description: 'Additional event data (theme, sponsors, etc.)',
      },
    },
    required: ['title', 'start_time'],
  },
};

export const updateEventTool = {
  name: 'updateEvent',
  description: 'Update an existing event. Use this as the conversation evolves and you learn new details.',
  input_schema: {
    type: 'object',
    properties: {
      event_id: {
        type: 'string',
        description: 'Event UUID',
      },
      title: {
        type: 'string',
        description: 'Event title/name',
      },
      description: {
        type: 'string',
        description: 'Event description',
      },
      location: {
        type: 'string',
        description: 'Venue or address',
      },
      start_time: {
        type: 'string',
        description: 'ISO 8601 datetime',
      },
      end_time: {
        type: 'string',
        description: 'ISO 8601 datetime',
      },
      status: {
        type: 'string',
        enum: ['draft', 'live', 'ended'],
        description: 'Event status',
      },
    },
    required: ['event_id'],
  },
};

export const getEventDetailsTool = {
  name: 'getEventDetails',
  description: 'Get full event details including metrics and ticket types. Use this to inform suggestions.',
  input_schema: {
    type: 'object',
    properties: {
      event_id: {
        type: 'string',
        description: 'Event UUID',
      },
    },
    required: ['event_id'],
  },
};

export const getEventMetricsTool = {
  name: 'getEventMetrics',
  description: 'Get real-time event metrics (sales, revenue, check-ins). Use this to answer "how are we doing?" questions.',
  input_schema: {
    type: 'object',
    properties: {
      event_id: {
        type: 'string',
        description: 'Event UUID',
      },
    },
    required: ['event_id'],
  },
};

// ==================== TICKET MANAGEMENT ====================

export const createTicketTypeTool = {
  name: 'createTicketType',
  description: 'Create a ticket type/tier (GA, VIP, Early Bird, etc.). Call this after event creation.',
  input_schema: {
    type: 'object',
    properties: {
      event_id: {
        type: 'string',
        description: 'Event UUID',
      },
      name: {
        type: 'string',
        description: 'Ticket tier name (e.g., "General Admission", "VIP")',
      },
      price_cents: {
        type: 'number',
        description: 'Price in cents (e.g., 2500 = $25.00)',
      },
      quantity_total: {
        type: 'number',
        description: 'Total available (null = unlimited)',
      },
      sale_start: {
        type: 'string',
        description: 'ISO 8601 datetime when sales begin',
      },
      sale_end: {
        type: 'string',
        description: 'ISO 8601 datetime when sales end',
      },
    },
    required: ['event_id', 'name', 'price_cents'],
  },
};

// ==================== ATTENDEE MANAGEMENT ====================

export const searchAttendeesTool = {
  name: 'searchAttendees',
  description: 'Search attendees by name, email, or phone. Use this to answer "who bought tickets?" questions.',
  input_schema: {
    type: 'object',
    properties: {
      event_id: {
        type: 'string',
        description: 'Event UUID',
      },
      search: {
        type: 'string',
        description: 'Search query (name, email, phone)',
      },
    },
    required: ['event_id'],
  },
};

export const getAttendeeListTool = {
  name: 'getAttendeeList',
  description: 'Get full attendee list for an event. Use for export or analytics.',
  input_schema: {
    type: 'object',
    properties: {
      event_id: {
        type: 'string',
        description: 'Event UUID',
      },
    },
    required: ['event_id'],
  },
};

// ==================== SPATIAL CONFIGURATION ====================

export const getSpatialConfigTool = {
  name: 'getSpatialConfig',
  description: 'Get current spatial configuration (zones, assets) for an event.',
  input_schema: {
    type: 'object',
    properties: {
      event_id: {
        type: 'string',
        description: 'Event UUID',
      },
    },
    required: ['event_id'],
  },
};

export const updateSpatialConfigTool = {
  name: 'updateSpatialConfig',
  description: 'Update spatial configuration (zones, assets). Use this to set up event layout.',
  input_schema: {
    type: 'object',
    properties: {
      event_id: {
        type: 'string',
        description: 'Event UUID',
      },
      zones: {
        type: 'array',
        description: 'Array of zone configurations',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            type: {
              type: 'string',
              description: 'Zone type: stage, bar, entry, seating, vendor, restroom, security',
            },
            bounds: {
              type: 'object',
              properties: {
                minX: { type: 'number' },
                maxX: { type: 'number' },
                minZ: { type: 'number' },
                maxZ: { type: 'number' },
                height: { type: 'number' },
              },
            },
            assets: {
              type: 'array',
              items: { type: 'string' },
              description: 'Asset IDs in this zone',
            },
            permissions: {
              type: 'array',
              items: { type: 'string' },
              description: 'Permission IDs for access control',
            },
            metadata: {
              type: 'object',
              description: 'Additional zone metadata',
            },
          },
        },
      },
      assets: {
        type: 'array',
        description: 'Array of asset configurations',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            type: {
              type: 'string',
              description: 'Asset type: stage, bar, seating, vendorBooth, entryGate, etc.',
            },
            position: {
              type: 'object',
              properties: {
                x: { type: 'number' },
                y: { type: 'number' },
                z: { type: 'number' },
                rotation: { type: 'number' },
              },
            },
            state: {
              type: 'string',
              description: 'Asset state: active, inactive, reserved',
            },
            assignedRole: {
              type: 'string',
              description: 'Role ID assigned to this asset',
            },
            metadata: {
              type: 'object',
              description: 'Additional asset metadata',
            },
          },
        },
      },
    },
    required: ['event_id'],
  },
};

// ==================== ROLE & STAFF CONFIGURATION ====================

export const getRoleConfigsTool = {
  name: 'getRoleConfigs',
  description: 'Get all staff roles configured for an event.',
  input_schema: {
    type: 'object',
    properties: {
      event_id: {
        type: 'string',
        description: 'Event UUID',
      },
    },
    required: ['event_id'],
  },
};

export const updateRoleConfigsTool = {
  name: 'updateRoleConfigs',
  description: 'Update staff roles and permissions. Use this to set up team structure.',
  input_schema: {
    type: 'object',
    properties: {
      event_id: {
        type: 'string',
        description: 'Event UUID',
      },
      roles: {
        type: 'array',
        description: 'Array of role configurations',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: {
              type: 'string',
              description: 'Role name (e.g., "Ticket Scanner", "Security", "Bartender")',
            },
            type: {
              type: 'string',
              description: 'Role type: staff, vendor, performer, admin',
            },
            capabilities: {
              type: 'array',
              items: { type: 'string' },
              description: 'Permissions: scan_tickets, manage_inventory, access_backstage, etc.',
            },
            visibilityRules: {
              type: 'object',
              properties: {
                visibleZones: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Zone IDs this role can see',
                },
                visibleAssets: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Asset IDs this role can see',
                },
                cameraBounds: {
                  type: 'object',
                  properties: {
                    minX: { type: 'number' },
                    maxX: { type: 'number' },
                    minZ: { type: 'number' },
                    maxZ: { type: 'number' },
                    minZoom: { type: 'number' },
                    maxZoom: { type: 'number' },
                  },
                },
                fogEnabled: {
                  type: 'boolean',
                  description: 'Whether to fog hidden areas',
                },
                greyedZones: {
                  type: 'array',
                  items: { type: 'string' },
                  description: 'Zone IDs shown greyed out',
                },
              },
            },
          },
        },
      },
    },
    required: ['event_id', 'roles'],
  },
};

// ==================== AI SERVICES ====================

export const classifyEventTool = {
  name: 'classifyEvent',
  description: 'Classify event type and get suggested zones/assets. Use this early in conversation.',
  input_schema: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        description: 'Event name',
      },
      description: {
        type: 'string',
        description: 'Event description',
      },
      expectedAttendance: {
        type: 'number',
        description: 'Expected number of attendees',
      },
      duration: {
        type: 'number',
        description: 'Duration in hours',
      },
      metadata: {
        type: 'object',
        description: 'Additional event metadata',
      },
    },
    required: ['name'],
  },
};

export const recommendInventoryTool = {
  name: 'recommendInventory',
  description: 'Get inventory recommendations based on event parameters.',
  input_schema: {
    type: 'object',
    properties: {
      eventType: {
        type: 'string',
        description: 'Event type (concert, festival, conference, etc.)',
      },
      expectedAttendance: {
        type: 'number',
        description: 'Expected number of attendees',
      },
      duration: {
        type: 'number',
        description: 'Duration in hours',
      },
      zones: {
        type: 'array',
        items: { type: 'string' },
        description: 'Zone names or types',
      },
      assets: {
        type: 'array',
        items: { type: 'string' },
        description: 'Asset names or types',
      },
    },
    required: ['eventType', 'expectedAttendance', 'duration'],
  },
};

export const suggestStaffingTool = {
  name: 'suggestStaffing',
  description: 'Get staffing suggestions (roles and headcount) based on event parameters.',
  input_schema: {
    type: 'object',
    properties: {
      eventType: {
        type: 'string',
        description: 'Event type (concert, festival, conference, etc.)',
      },
      expectedAttendance: {
        type: 'number',
        description: 'Expected number of attendees',
      },
      duration: {
        type: 'number',
        description: 'Duration in hours',
      },
      zones: {
        type: 'array',
        items: { type: 'string' },
        description: 'Zone names or types',
      },
      assets: {
        type: 'array',
        items: { type: 'string' },
        description: 'Asset names or types',
      },
    },
    required: ['eventType', 'expectedAttendance', 'duration'],
  },
};

// ==================== TOOL REGISTRY ====================

export const allTools = [
  // Event Management
  createEventTool,
  updateEventTool,
  getEventDetailsTool,
  getEventMetricsTool,

  // Ticket Management
  createTicketTypeTool,

  // Attendee Management
  searchAttendeesTool,
  getAttendeeListTool,

  // Spatial Configuration
  getSpatialConfigTool,
  updateSpatialConfigTool,

  // Role & Staff Configuration
  getRoleConfigsTool,
  updateRoleConfigsTool,

  // AI Services
  classifyEventTool,
  recommendInventoryTool,
  suggestStaffingTool,
];

export type ToolName =
  | 'createEvent'
  | 'updateEvent'
  | 'getEventDetails'
  | 'getEventMetrics'
  | 'createTicketType'
  | 'searchAttendees'
  | 'getAttendeeList'
  | 'getSpatialConfig'
  | 'updateSpatialConfig'
  | 'getRoleConfigs'
  | 'updateRoleConfigs'
  | 'classifyEvent'
  | 'recommendInventory'
  | 'suggestStaffing';
