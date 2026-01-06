import { v4 as uuidv4 } from 'uuid';
import pool from '../db/connection.js';
import eventService from './events.js';
import consentService from './consents.js';
import { logActivity } from './analytics.js';

export interface Ticket {
  id: string;
  event_id: string;
  ticket_type_id: string;
  attendee_id: string;
  status: 'valid' | 'used' | 'refunded' | 'cancelled';
  qr_code: string;
  transferable: boolean;
  metadata?: any;
  purchased_at: Date;
}

export interface PurchaseRequest {
  event_id: string;
  ticket_type_id: string;
  quantity: number;
  attendee: {
    first_name: string;
    last_name: string;
    email?: string;
    phone: string;
  };
  sms_opt_in: boolean;
  ip_address?: string;
  user_agent?: string;
}

export class TicketService {
  async purchaseTickets(purchase: PurchaseRequest): Promise<Ticket[]> {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // Check capacity
      const hasCapacity = await eventService.checkCapacity(
        purchase.ticket_type_id,
        purchase.quantity
      );

      if (!hasCapacity) {
        throw new Error('Insufficient ticket capacity');
      }

      // Get ticket type for pricing
      const ticketTypeResult = await client.query(
        'SELECT * FROM ticket_types WHERE id = $1',
        [purchase.ticket_type_id]
      );

      if (ticketTypeResult.rows.length === 0) {
        throw new Error('Ticket type not found');
      }

      const ticketType = ticketTypeResult.rows[0];

      // Create or find attendee
      let attendeeId: string;
      const attendeeResult = await client.query(
        `SELECT id FROM attendees 
         WHERE email = $1 AND phone = $2`,
        [purchase.attendee.email || '', purchase.attendee.phone]
      );

      if (attendeeResult.rows.length > 0) {
        attendeeId = attendeeResult.rows[0].id;
      } else {
        const newAttendeeResult = await client.query(
          `INSERT INTO attendees (first_name, last_name, email, phone, source)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id`,
          [
            purchase.attendee.first_name,
            purchase.attendee.last_name,
            purchase.attendee.email || null,
            purchase.attendee.phone,
            'checkout',
          ]
        );
        attendeeId = newAttendeeResult.rows[0].id;
      }

      // Record consent if opted in
      if (purchase.sms_opt_in) {
        await consentService.recordConsent(
          attendeeId,
          'sms_marketing',
          true,
          'checkout',
          purchase.ip_address,
          purchase.user_agent
        );
      }

      // Create tickets
      const tickets: Ticket[] = [];
      for (let i = 0; i < purchase.quantity; i++) {
        const qrCode = uuidv4();
        const ticketResult = await client.query(
          `INSERT INTO tickets (event_id, ticket_type_id, attendee_id, qr_code, status)
           VALUES ($1, $2, $3, $4, 'valid')
           RETURNING *`,
          [purchase.event_id, purchase.ticket_type_id, attendeeId, qrCode]
        );

        tickets.push(this.mapTicket(ticketResult.rows[0]));

        // Log activity
        await logActivity(
          'ticket_purchased',
          'ticket',
          ticketResult.rows[0].id,
          { ticket_type_id: purchase.ticket_type_id, attendee_id: attendeeId }
        );
      }

      // Increment ticket sales
      await eventService.incrementTicketSales(purchase.ticket_type_id, purchase.quantity);

      await client.query('COMMIT');

      return tickets;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getTicketByQrCode(qrCode: string): Promise<Ticket | null> {
    const result = await pool.query(
      `SELECT t.*, e.business_id 
       FROM tickets t
       JOIN events e ON t.event_id = e.id
       WHERE t.qr_code = $1`,
      [qrCode]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapTicket(result.rows[0]);
  }

  async getTicketById(ticketId: string): Promise<Ticket | null> {
    const result = await pool.query('SELECT * FROM tickets WHERE id = $1', [ticketId]);

    if (result.rows.length === 0) {
      return null;
    }

    return this.mapTicket(result.rows[0]);
  }

  async scanTicket(qrCode: string, deviceId?: string): Promise<{ ticket: Ticket; alreadyScanned: boolean }> {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const ticket = await this.getTicketByQrCode(qrCode);

      if (!ticket) {
        throw new Error('Ticket not found');
      }

      if (ticket.status !== 'valid') {
        throw new Error(`Ticket is ${ticket.status}`);
      }

      // Check if already scanned
      const existingScan = await client.query(
        'SELECT id FROM scans WHERE ticket_id = $1',
        [ticket.id]
      );

      const alreadyScanned = existingScan.rows.length > 0;

      if (!alreadyScanned) {
        // Record scan
        await client.query(
          'INSERT INTO scans (ticket_id, device_id) VALUES ($1, $2)',
          [ticket.id, deviceId || null]
        );

        // Mark ticket as used
        await client.query(
          "UPDATE tickets SET status = 'used' WHERE id = $1",
          [ticket.id]
        );

        // Update event metrics
        await client.query(
          'UPDATE event_metrics SET scans_count = scans_count + 1 WHERE event_id = $1',
          [ticket.event_id]
        );

        // Log activity
        await logActivity(
          'ticket_scanned',
          'ticket',
          ticket.id,
          { device_id: deviceId }
        );
      }

      await client.query('COMMIT');

      return { ticket, alreadyScanned };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async updateTicketStatus(
    ticketId: string,
    status: 'valid' | 'used' | 'refunded' | 'cancelled'
  ): Promise<Ticket> {
    const result = await pool.query(
      'UPDATE tickets SET status = $1 WHERE id = $2 RETURNING *',
      [status, ticketId]
    );

    if (result.rows.length === 0) {
      throw new Error('Ticket not found');
    }

    return this.mapTicket(result.rows[0]);
  }

  private mapTicket(row: any): Ticket {
    return {
      id: row.id,
      event_id: row.event_id,
      ticket_type_id: row.ticket_type_id,
      attendee_id: row.attendee_id,
      status: row.status,
      qr_code: row.qr_code,
      transferable: row.transferable,
      metadata: row.metadata ? (typeof row.metadata === 'string' ? JSON.parse(row.metadata) : row.metadata) : null,
      purchased_at: row.purchased_at,
    };
  }
}

export default new TicketService();

