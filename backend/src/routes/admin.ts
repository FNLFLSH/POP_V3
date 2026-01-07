import { Router } from 'express';
import multer from 'multer';
import { authenticateToken, requireAdmin, AuthRequest } from '../middleware/auth.js';
import analyticsService from '../services/analytics.js';
import consentService from '../services/consents.js';
import eventService from '../services/events.js';
import storageService from '../services/storage.js';
import pool from '../db/connection.js';

const upload = multer({ storage: multer.memoryStorage() });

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

// POST /api/admin/upload-image - Upload event cover image
router.post('/upload-image', upload.single('image'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const imageUrl = await storageService.uploadImage(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );

    res.json({ imageUrl });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/events - Create event (admin can create for any business)
router.post('/events', async (req: AuthRequest, res) => {
  try {
    const { title, description, location, start_time, end_time, status, metadata } = req.body;

    if (!title || !start_time) {
      return res.status(400).json({ error: 'Title and start_time are required' });
    }

    // For admin, create a default business or use first available business
    // In production, you might want to allow selecting a business
    const businessResult = await pool.query('SELECT id FROM businesses LIMIT 1');
    
    if (businessResult.rows.length === 0) {
      return res.status(400).json({ error: 'No business found. Please create a business first.' });
    }

    const businessId = businessResult.rows[0].id;

    const event = await eventService.createEvent(businessId, {
      title,
      description,
      location,
      start_time: new Date(start_time),
      end_time: end_time ? new Date(end_time) : undefined,
      status: status || 'live',
      metadata: metadata || null,
    });

    res.status(201).json({ event });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/admin/events/:id/ticket-types - Add ticket type to event
router.post('/events/:id/ticket-types', async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { name, price_cents, quantity_total, sale_start, sale_end } = req.body;

    if (!name || price_cents === undefined) {
      return res.status(400).json({ error: 'Name and price_cents are required' });
    }

    const ticketType = await eventService.createTicketType(id, {
      name,
      price_cents: parseInt(price_cents, 10),
      quantity_total: quantity_total ? parseInt(quantity_total, 10) : undefined,
      sale_start: sale_start ? new Date(sale_start) : undefined,
      sale_end: sale_end ? new Date(sale_end) : undefined,
    });

    res.status(201).json({ ticket_type: ticketType });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

