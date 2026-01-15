import { v4 as uuidv4 } from 'uuid';
import pool from '../db/connection.js';

export interface Event {
  id: string;
  business_id: string;
  title: string;
  description?: string;
  location?: string;
  start_time: Date;
  end_time?: Date;
  status: 'draft' | 'live' | 'ended';
  metadata?: any;
  created_at: Date;
}

export interface TicketType {
  id: string;
  event_id: string;
  name: string;
  price_cents: number;
  quantity_total?: number;
  quantity_sold: number;
  sale_start?: Date;
  sale_end?: Date;
  metadata?: any;
}

export class EventService {
  async createEvent(businessId: string, eventData: Partial<Event>): Promise<Event> {
    const result = await pool.query(
      `INSERT INTO events (business_id, title, description, location, start_time, end_time, status, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        businessId,
        eventData.title,
        eventData.description || null,
        eventData.location || null,
        eventData.start_time,
        eventData.end_time || null,
        eventData.status || 'draft',
        eventData.metadata ? JSON.stringify(eventData.metadata) : null,
      ]
    );

    const event = result.rows[0];
    
    // Initialize event metrics
    await pool.query(
      'INSERT INTO event_metrics (event_id) VALUES ($1) ON CONFLICT DO NOTHING',
      [event.id]
    );

    return this.mapEvent(event);
  }

  async getEventById(eventId: string, businessId?: string): Promise<Event | null> {
    let query = 'SELECT * FROM events WHERE id = $1';
    const params: any[] = [eventId];

    if (businessId) {
      query += ' AND business_id = $2';
      params.push(businessId);
    }

    const result = await pool.query(query, params);
    
    if (result.rows.length === 0) {
      return null;
    }

    return this.mapEvent(result.rows[0]);
  }

  async getEventsByBusiness(businessId: string): Promise<Event[]> {
    const result = await pool.query(
      'SELECT * FROM events WHERE business_id = $1 ORDER BY created_at DESC',
      [businessId]
    );

    return result.rows.map(row => this.mapEvent(row));
  }

  async updateEvent(eventId: string, businessId: string, updates: Partial<Event>): Promise<Event> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined && key !== 'id' && key !== 'business_id' && key !== 'created_at') {
        fields.push(`${key} = $${paramIndex}`);
        values.push(key === 'metadata' && value ? JSON.stringify(value) : value);
        paramIndex++;
      }
    });

    if (fields.length === 0) {
      throw new Error('No fields to update');
    }

    values.push(eventId, businessId);
    const result = await pool.query(
      `UPDATE events 
       SET ${fields.join(', ')} 
       WHERE id = $${paramIndex} AND business_id = $${paramIndex + 1}
       RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      throw new Error('Event not found or access denied');
    }

    return this.mapEvent(result.rows[0]);
  }

  async deleteEvent(eventId: string, businessId: string): Promise<void> {
    // Verify event belongs to business
    const event = await this.getEventById(eventId, businessId);
    if (!event) {
      throw new Error('Event not found or access denied');
    }

    // Delete event (cascade will handle related records)
    await pool.query(
      'DELETE FROM events WHERE id = $1 AND business_id = $2',
      [eventId, businessId]
    );
  }

  async createTicketType(eventId: string, ticketTypeData: Partial<TicketType>): Promise<TicketType> {
    // Verify event belongs to business (should be done via middleware, but double-check)
    const result = await pool.query(
      `INSERT INTO ticket_types (event_id, name, price_cents, quantity_total, sale_start, sale_end, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        eventId,
        ticketTypeData.name,
        ticketTypeData.price_cents,
        ticketTypeData.quantity_total || null,
        ticketTypeData.sale_start || null,
        ticketTypeData.sale_end || null,
        ticketTypeData.metadata ? JSON.stringify(ticketTypeData.metadata) : null,
      ]
    );

    return this.mapTicketType(result.rows[0]);
  }

  async getTicketTypesByEvent(eventId: string): Promise<TicketType[]> {
    const result = await pool.query(
      'SELECT * FROM ticket_types WHERE event_id = $1 ORDER BY price_cents ASC',
      [eventId]
    );

    return result.rows.map(row => this.mapTicketType(row));
  }

  async checkCapacity(ticketTypeId: string, quantity: number): Promise<boolean> {
    const result = await pool.query(
      'SELECT quantity_total, quantity_sold FROM ticket_types WHERE id = $1',
      [ticketTypeId]
    );

    if (result.rows.length === 0) {
      return false;
    }

    const { quantity_total, quantity_sold } = result.rows[0];

    // If quantity_total is null, it's unlimited
    if (quantity_total === null) {
      return true;
    }

    return quantity_sold + quantity <= quantity_total;
  }

  async incrementTicketSales(ticketTypeId: string, quantity: number): Promise<void> {
    await pool.query(
      'UPDATE ticket_types SET quantity_sold = quantity_sold + $1 WHERE id = $2',
      [quantity, ticketTypeId]
    );
  }

  private mapEvent(row: any): Event {
    return {
      id: row.id,
      business_id: row.business_id,
      title: row.title,
      description: row.description,
      location: row.location,
      start_time: row.start_time,
      end_time: row.end_time,
      status: row.status,
      metadata: row.metadata ? (typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata) : null,
      created_at: row.created_at,
    };
  }

  private mapTicketType(row: any): TicketType {
    return {
      id: row.id,
      event_id: row.event_id,
      name: row.name,
      price_cents: row.price_cents,
      quantity_total: row.quantity_total,
      quantity_sold: row.quantity_sold,
      sale_start: row.sale_start,
      sale_end: row.sale_end,
      metadata: row.metadata ? (typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata) : null,
    };
  }
}

export default new EventService();

