import eventService from '../services/events.js';
import analyticsService from '../services/analytics.js';
import spatialService from '../services/spatial.js';
import eventClassifier from '../services/ai/eventClassifier.js';
import inventoryRecommender from '../services/ai/inventoryRecommender.js';
import staffingSuggestions from '../services/ai/staffingSuggestions.js';
import { ToolName } from './tools.js';

/**
 * Tool Handlers for MCP Event Planner Agent
 * These functions execute the actual logic when tools are called
 */

export interface ToolContext {
  userId: string;
  businessId: string;
}

// ==================== EVENT MANAGEMENT ====================

export async function handleCreateEvent(params: any, context: ToolContext) {
  try {
    const { title, description, location, start_time, end_time, status, metadata } = params;

    if (!title || !start_time) {
      throw new Error('Title and start_time are required');
    }

    const event = await eventService.createEvent(context.businessId, {
      title,
      description,
      location,
      start_time: new Date(start_time),
      end_time: end_time ? new Date(end_time) : undefined,
      status: status || 'draft',
      metadata: metadata || null,
    });

    return { event };
  } catch (error: any) {
    throw new Error(`Failed to create event: ${error.message}`);
  }
}

export async function handleUpdateEvent(params: any, context: ToolContext) {
  try {
    const { event_id, ...updateFields } = params;

    if (!event_id) {
      throw new Error('event_id is required');
    }

    const updates: any = {};
    if (updateFields.title) updates.title = updateFields.title;
    if (updateFields.description !== undefined) updates.description = updateFields.description;
    if (updateFields.location !== undefined) updates.location = updateFields.location;
    if (updateFields.start_time) updates.start_time = new Date(updateFields.start_time);
    if (updateFields.end_time !== undefined) {
      updates.end_time = updateFields.end_time ? new Date(updateFields.end_time) : null;
    }
    if (updateFields.status) updates.status = updateFields.status;

    const event = await eventService.updateEvent(event_id, context.businessId, updates);
    return { event };
  } catch (error: any) {
    throw new Error(`Failed to update event: ${error.message}`);
  }
}

export async function handleGetEventDetails(params: any, context: ToolContext) {
  try {
    const { event_id } = params;

    if (!event_id) {
      throw new Error('event_id is required');
    }

    const event = await eventService.getEventById(event_id, context.businessId);
    if (!event) {
      throw new Error('Event not found');
    }

    const metrics = await analyticsService.getEventMetrics(event_id, context.businessId);
    const ticketTypes = await eventService.getTicketTypesByEvent(event_id);

    return {
      event,
      metrics: metrics || {
        event_id,
        tickets_sold: 0,
        revenue_cents: 0,
        scans_count: 0,
      },
      ticket_types: ticketTypes,
    };
  } catch (error: any) {
    throw new Error(`Failed to get event details: ${error.message}`);
  }
}

export async function handleGetEventMetrics(params: any, context: ToolContext) {
  try {
    const { event_id } = params;

    if (!event_id) {
      throw new Error('event_id is required');
    }

    const metrics = await analyticsService.getEventMetrics(event_id, context.businessId);
    return {
      metrics: metrics || {
        event_id,
        tickets_sold: 0,
        revenue_cents: 0,
        scans_count: 0,
      },
    };
  } catch (error: any) {
    throw new Error(`Failed to get event metrics: ${error.message}`);
  }
}

// ==================== TICKET MANAGEMENT ====================

export async function handleCreateTicketType(params: any, context: ToolContext) {
  try {
    const { event_id, name, price_cents, quantity_total, sale_start, sale_end } = params;

    if (!event_id || !name || price_cents === undefined) {
      throw new Error('event_id, name, and price_cents are required');
    }

    // Verify event belongs to business
    const event = await eventService.getEventById(event_id, context.businessId);
    if (!event) {
      throw new Error('Event not found');
    }

    const ticketType = await eventService.createTicketType(event_id, {
      name,
      price_cents: parseInt(price_cents, 10),
      quantity_total: quantity_total ? parseInt(quantity_total, 10) : undefined,
      sale_start: sale_start ? new Date(sale_start) : undefined,
      sale_end: sale_end ? new Date(sale_end) : undefined,
    });

    return { ticket_type: ticketType };
  } catch (error: any) {
    throw new Error(`Failed to create ticket type: ${error.message}`);
  }
}

// ==================== ATTENDEE MANAGEMENT ====================

export async function handleSearchAttendees(params: any, context: ToolContext) {
  try {
    const { event_id, search } = params;

    if (!event_id) {
      throw new Error('event_id is required');
    }

    // Verify event belongs to business
    const event = await eventService.getEventById(event_id, context.businessId);
    if (!event) {
      throw new Error('Event not found');
    }

    let attendees = await analyticsService.getAttendeesByEvent(event_id, context.businessId);

    // Apply search filter if provided
    if (search) {
      const searchLower = search.toLowerCase();
      attendees = attendees.filter(
        (a: any) =>
          a.first_name?.toLowerCase().includes(searchLower) ||
          a.last_name?.toLowerCase().includes(searchLower) ||
          a.email?.toLowerCase().includes(searchLower) ||
          a.phone?.includes(search)
      );
    }

    return { attendees };
  } catch (error: any) {
    throw new Error(`Failed to search attendees: ${error.message}`);
  }
}

export async function handleGetAttendeeList(params: any, context: ToolContext) {
  try {
    const { event_id } = params;

    if (!event_id) {
      throw new Error('event_id is required');
    }

    // Verify event belongs to business
    const event = await eventService.getEventById(event_id, context.businessId);
    if (!event) {
      throw new Error('Event not found');
    }

    const attendees = await analyticsService.getAttendeesByEvent(event_id, context.businessId);
    return { attendees };
  } catch (error: any) {
    throw new Error(`Failed to get attendee list: ${error.message}`);
  }
}

// ==================== SPATIAL CONFIGURATION ====================

export async function handleGetSpatialConfig(params: any, context: ToolContext) {
  try {
    const { event_id } = params;

    if (!event_id) {
      throw new Error('event_id is required');
    }

    const config = await spatialService.getSpatialConfig(event_id, context.businessId);
    if (!config) {
      throw new Error('Event not found');
    }

    return { spatial_config: config };
  } catch (error: any) {
    throw new Error(`Failed to get spatial config: ${error.message}`);
  }
}

export async function handleUpdateSpatialConfig(params: any, context: ToolContext) {
  try {
    const { event_id, zones, assets } = params;

    if (!event_id) {
      throw new Error('event_id is required');
    }

    const config = await spatialService.updateSpatialConfig(event_id, context.businessId, {
      zones,
      assets,
    });

    return { spatial_config: config };
  } catch (error: any) {
    if (error.message.includes('not found')) {
      throw new Error('Event not found');
    }
    throw new Error(`Failed to update spatial config: ${error.message}`);
  }
}

// ==================== ROLE & STAFF CONFIGURATION ====================

export async function handleGetRoleConfigs(params: any, context: ToolContext) {
  try {
    const { event_id } = params;

    if (!event_id) {
      throw new Error('event_id is required');
    }

    const roles = await spatialService.getRoleConfigs(event_id, context.businessId);
    return { roles };
  } catch (error: any) {
    throw new Error(`Failed to get role configs: ${error.message}`);
  }
}

export async function handleUpdateRoleConfigs(params: any, context: ToolContext) {
  try {
    const { event_id, roles } = params;

    if (!event_id || !Array.isArray(roles)) {
      throw new Error('event_id and roles array are required');
    }

    const updatedRoles = await spatialService.updateRoleConfigs(event_id, context.businessId, roles);
    return { roles: updatedRoles };
  } catch (error: any) {
    if (error.message.includes('not found')) {
      throw new Error('Event not found');
    }
    throw new Error(`Failed to update role configs: ${error.message}`);
  }
}

// ==================== AI SERVICES ====================

export async function handleClassifyEvent(params: any, context: ToolContext) {
  try {
    const { name, description, expectedAttendance, duration, metadata } = params;

    if (!name) {
      throw new Error('Event name is required');
    }

    const classification = await eventClassifier.classifyEvent({
      name,
      description,
      expectedAttendance,
      duration,
      metadata,
    });

    return classification;
  } catch (error: any) {
    throw new Error(`Failed to classify event: ${error.message}`);
  }
}

export async function handleRecommendInventory(params: any, context: ToolContext) {
  try {
    const { eventType, expectedAttendance, duration, zones, assets } = params;

    if (!eventType || !expectedAttendance || !duration) {
      throw new Error('eventType, expectedAttendance, and duration are required');
    }

    const recommendations = await inventoryRecommender.recommendInventory({
      eventType,
      expectedAttendance: parseInt(expectedAttendance, 10),
      duration: parseFloat(duration),
      zones: zones || [],
      assets: assets || [],
    });

    return recommendations;
  } catch (error: any) {
    throw new Error(`Failed to recommend inventory: ${error.message}`);
  }
}

export async function handleSuggestStaffing(params: any, context: ToolContext) {
  try {
    const { eventType, expectedAttendance, duration, zones, assets } = params;

    if (!eventType || !expectedAttendance || !duration) {
      throw new Error('eventType, expectedAttendance, and duration are required');
    }

    const suggestions = await staffingSuggestions.suggestStaffing({
      eventType,
      expectedAttendance: parseInt(expectedAttendance, 10),
      duration: parseFloat(duration),
      zones: zones || [],
      assets: assets || [],
    });

    return suggestions;
  } catch (error: any) {
    throw new Error(`Failed to suggest staffing: ${error.message}`);
  }
}

// ==================== TOOL ROUTER ====================

export async function executeTool(toolName: ToolName, params: any, context: ToolContext): Promise<any> {
  switch (toolName) {
    case 'createEvent':
      return handleCreateEvent(params, context);
    case 'updateEvent':
      return handleUpdateEvent(params, context);
    case 'getEventDetails':
      return handleGetEventDetails(params, context);
    case 'getEventMetrics':
      return handleGetEventMetrics(params, context);
    case 'createTicketType':
      return handleCreateTicketType(params, context);
    case 'searchAttendees':
      return handleSearchAttendees(params, context);
    case 'getAttendeeList':
      return handleGetAttendeeList(params, context);
    case 'getSpatialConfig':
      return handleGetSpatialConfig(params, context);
    case 'updateSpatialConfig':
      return handleUpdateSpatialConfig(params, context);
    case 'getRoleConfigs':
      return handleGetRoleConfigs(params, context);
    case 'updateRoleConfigs':
      return handleUpdateRoleConfigs(params, context);
    case 'classifyEvent':
      return handleClassifyEvent(params, context);
    case 'recommendInventory':
      return handleRecommendInventory(params, context);
    case 'suggestStaffing':
      return handleSuggestStaffing(params, context);
    default:
      throw new Error(`Unknown tool: ${toolName}`);
  }
}
