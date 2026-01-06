import pool from '../db/connection.js';

const CONSENT_VERSION = '1.0'; // Update when policy changes

export interface Consent {
  id: string;
  attendee_id: string;
  consent_type: 'sms_marketing' | 'email_marketing' | 'platform_updates';
  consent_given: boolean;
  consent_source: string;
  consent_version: string;
  ip_address?: string;
  user_agent?: string;
  created_at: Date;
}

export class ConsentService {
  async recordConsent(
    attendeeId: string,
    consentType: 'sms_marketing' | 'email_marketing' | 'platform_updates',
    consentGiven: boolean,
    source: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<Consent> {
    const result = await pool.query(
      `INSERT INTO consents 
       (attendee_id, consent_type, consent_given, consent_source, consent_version, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        attendeeId,
        consentType,
        consentGiven,
        source,
        CONSENT_VERSION,
        ipAddress || null,
        userAgent || null,
      ]
    );

    return this.mapConsent(result.rows[0]);
  }

  async getConsentsByAttendee(attendeeId: string): Promise<Consent[]> {
    const result = await pool.query(
      'SELECT * FROM consents WHERE attendee_id = $1 ORDER BY created_at DESC',
      [attendeeId]
    );

    return result.rows.map(row => this.mapConsent(row));
  }

  async hasConsent(
    attendeeId: string,
    consentType: 'sms_marketing' | 'email_marketing' | 'platform_updates'
  ): Promise<boolean> {
    const result = await pool.query(
      `SELECT consent_given FROM consents 
       WHERE attendee_id = $1 AND consent_type = $2 
       ORDER BY created_at DESC 
       LIMIT 1`,
      [attendeeId, consentType]
    );

    if (result.rows.length === 0) {
      return false;
    }

    return result.rows[0].consent_given === true;
  }

  async getSmsOptInCount(businessId?: string): Promise<number> {
    let query = `
      SELECT COUNT(DISTINCT c.attendee_id) as count
      FROM consents c
      WHERE c.consent_type = 'sms_marketing' AND c.consent_given = true
    `;

    const params: any[] = [];

    if (businessId) {
      query += `
        AND c.attendee_id IN (
          SELECT DISTINCT t.attendee_id
          FROM tickets t
          JOIN events e ON t.event_id = e.id
          WHERE e.business_id = $1
        )
      `;
      params.push(businessId);
    }

    const result = await pool.query(query, params);
    return parseInt(result.rows[0].count, 10);
  }

  private mapConsent(row: any): Consent {
    return {
      id: row.id,
      attendee_id: row.attendee_id,
      consent_type: row.consent_type,
      consent_given: row.consent_given,
      consent_source: row.consent_source,
      consent_version: row.consent_version,
      ip_address: row.ip_address,
      user_agent: row.user_agent,
      created_at: row.created_at,
    };
  }
}

export default new ConsentService();

