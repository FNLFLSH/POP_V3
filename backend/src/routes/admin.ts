import { Router } from 'express';
import { authenticateToken, requireAdmin, AuthRequest } from '../middleware/auth.js';
import analyticsService from '../services/analytics.js';
import consentService from '../services/consents.js';
import pool from '../db/connection.js';

const router = Router();

// All admin routes require authentication and admin role
router.use(authenticateToken);
router.use(requireAdmin);

// GET /api/admin/analytics - Global metrics
router.get('/analytics', async (req: AuthRequest, res) => {
  try {
    const metrics = await analyticsService.getGlobalMetrics();
    res.json(metrics);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/admin/events - All events (aggregated)
router.get('/events', async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT 
         e.id,
         e.title,
         e.status,
         e.start_time,
         e.location,
         b.name as business_name,
         COALESCE(em.tickets_sold, 0) as tickets_sold,
         COALESCE(em.revenue_cents, 0) as revenue_cents,
         COALESCE(em.scans_count, 0) as scans_count
       FROM events e
       JOIN businesses b ON e.business_id = b.id
       LEFT JOIN event_metrics em ON e.id = em.event_id
       ORDER BY e.created_at DESC
       LIMIT 100`
    );

    res.json({ events: result.rows });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/admin/metrics - Platform-wide stats
router.get('/metrics', async (req: AuthRequest, res) => {
  try {
    const globalMetrics = await analyticsService.getGlobalMetrics();
    const smsSubscribers = await consentService.getSmsOptInCount();

    // Get additional aggregated stats
    const revenueResult = await pool.query(
      `SELECT 
         COALESCE(SUM(revenue_cents), 0) as total_revenue,
         COALESCE(AVG(revenue_cents), 0) as avg_revenue_per_event,
         COUNT(*) as events_with_revenue
       FROM event_metrics
       WHERE revenue_cents > 0`
    );

    const ticketsResult = await pool.query(
      `SELECT 
         COALESCE(AVG(tickets_sold), 0) as avg_tickets_per_event,
         COALESCE(MAX(tickets_sold), 0) as max_tickets_per_event
       FROM event_metrics
       WHERE tickets_sold > 0`
    );

    res.json({
      ...globalMetrics,
      total_sms_subscribers: smsSubscribers,
      revenue_stats: {
        total_revenue_cents: parseInt(revenueResult.rows[0].total_revenue, 10),
        avg_revenue_per_event_cents: parseInt(revenueResult.rows[0].avg_revenue_per_event, 10),
        events_with_revenue: parseInt(revenueResult.rows[0].events_with_revenue, 10),
      },
      ticket_stats: {
        avg_tickets_per_event: parseInt(ticketsResult.rows[0].avg_tickets_per_event, 10),
        max_tickets_per_event: parseInt(ticketsResult.rows[0].max_tickets_per_event, 10),
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

