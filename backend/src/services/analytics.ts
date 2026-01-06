import pool from '../db/connection.js';

export interface EventMetrics {
  event_id: string;
  tickets_sold: number;
  revenue_cents: number;
  scans_count: number;
  updated_at: Date;
}

export async function logActivity(
  eventType: string,
  entityType: string,
  entityId: string,
  payload?: any
): Promise<void> {
  await pool.query(
    `INSERT INTO event_activity_log (event_type, entity_type, entity_id, payload)
     VALUES ($1, $2, $3, $4)`,
    [
      eventType,
      entityType,
      entityId,
      payload ? JSON.stringify(payload) : null,
    ]
  );
}

export async function updateEventMetrics(
  eventId: string,
  ticketsSoldDelta: number = 0,
  revenueCentsDelta: number = 0,
  scansCountDelta: number = 0
): Promise<void> {
  await pool.query(
    `INSERT INTO event_metrics (event_id, tickets_sold, revenue_cents, scans_count, updated_at)
     VALUES ($1, $2, $3, $4, now())
     ON CONFLICT (event_id) 
     DO UPDATE SET 
       tickets_sold = event_metrics.tickets_sold + $2,
       revenue_cents = event_metrics.revenue_cents + $3,
       scans_count = event_metrics.scans_count + $4,
       updated_at = now()`,
    [eventId, ticketsSoldDelta, revenueCentsDelta, scansCountDelta]
  );
}

export class AnalyticsService {
  async getEventMetrics(eventId: string, businessId: string): Promise<EventMetrics | null> {
    const result = await pool.query(
      `SELECT em.* 
       FROM event_metrics em
       JOIN events e ON em.event_id = e.id
       WHERE em.event_id = $1 AND e.business_id = $2`,
      [eventId, businessId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return {
      event_id: result.rows[0].event_id,
      tickets_sold: result.rows[0].tickets_sold,
      revenue_cents: result.rows[0].revenue_cents,
      scans_count: result.rows[0].scans_count,
      updated_at: result.rows[0].updated_at,
    };
  }

  async getBusinessMetrics(businessId: string): Promise<{
    total_events: number;
    total_tickets_sold: number;
    total_revenue_cents: number;
    total_scans: number;
  }> {
    const result = await pool.query(
      `SELECT 
         COUNT(DISTINCT e.id) as total_events,
         COALESCE(SUM(em.tickets_sold), 0) as total_tickets_sold,
         COALESCE(SUM(em.revenue_cents), 0) as total_revenue_cents,
         COALESCE(SUM(em.scans_count), 0) as total_scans
       FROM events e
       LEFT JOIN event_metrics em ON e.id = em.event_id
       WHERE e.business_id = $1`,
      [businessId]
    );

    return {
      total_events: parseInt(result.rows[0].total_events, 10),
      total_tickets_sold: parseInt(result.rows[0].total_tickets_sold, 10),
      total_revenue_cents: parseInt(result.rows[0].total_revenue_cents, 10),
      total_scans: parseInt(result.rows[0].total_scans, 10),
    };
  }

  // POP Admin - Aggregated metrics only (no raw cross-business data)
  async getGlobalMetrics(): Promise<{
    total_events: number;
    total_tickets_sold: number;
    total_revenue_cents: number;
    total_sms_subscribers: number;
    total_businesses: number;
  }> {
    const eventsResult = await pool.query(
      `SELECT 
         COUNT(DISTINCT e.id) as total_events,
         COALESCE(SUM(em.tickets_sold), 0) as total_tickets_sold,
         COALESCE(SUM(em.revenue_cents), 0) as total_revenue_cents,
         COUNT(DISTINCT e.business_id) as total_businesses
       FROM events e
       LEFT JOIN event_metrics em ON e.id = em.event_id`
    );

    const smsResult = await pool.query(
      `SELECT COUNT(DISTINCT attendee_id) as total_sms_subscribers
       FROM consents
       WHERE consent_type = 'sms_marketing' AND consent_given = true`
    );

    return {
      total_events: parseInt(eventsResult.rows[0].total_events, 10),
      total_tickets_sold: parseInt(eventsResult.rows[0].total_tickets_sold, 10),
      total_revenue_cents: parseInt(eventsResult.rows[0].total_revenue_cents, 10),
      total_sms_subscribers: parseInt(smsResult.rows[0].total_sms_subscribers, 10),
      total_businesses: parseInt(eventsResult.rows[0].total_businesses, 10),
    };
  }

  async getEventsByBusiness(businessId: string): Promise<any[]> {
    const result = await pool.query(
      `SELECT 
         e.id,
         e.title,
         e.status,
         e.start_time,
         COALESCE(em.tickets_sold, 0) as tickets_sold,
         COALESCE(em.revenue_cents, 0) as revenue_cents,
         COALESCE(em.scans_count, 0) as scans_count
       FROM events e
       LEFT JOIN event_metrics em ON e.id = em.event_id
       WHERE e.business_id = $1
       ORDER BY e.created_at DESC`,
      [businessId]
    );

    return result.rows;
  }

  async getAttendeesByEvent(eventId: string, businessId: string): Promise<any[]> {
    const result = await pool.query(
      `SELECT 
         a.id,
         a.first_name,
         a.last_name,
         a.email,
         a.phone,
         tt.name as ticket_type,
         t.status as ticket_status,
         t.purchased_at,
         CASE WHEN s.id IS NOT NULL THEN true ELSE false END as checked_in
       FROM tickets t
       JOIN attendees a ON t.attendee_id = a.id
       JOIN ticket_types tt ON t.ticket_type_id = tt.id
       JOIN events e ON t.event_id = e.id
       LEFT JOIN scans s ON t.id = s.ticket_id
       WHERE t.event_id = $1 AND e.business_id = $2
       ORDER BY t.purchased_at DESC`,
      [eventId, businessId]
    );

    return result.rows;
  }
}

export default new AnalyticsService();

