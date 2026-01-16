import { Router } from 'express';
import multer from 'multer';
import { authenticateToken, requireBusiness, AuthRequest } from '../middleware/auth.js';
import eventService from '../services/events.js';
import analyticsService from '../services/analytics.js';
import storageService from '../services/storage.js';

const upload = multer({ storage: multer.memoryStorage() });

const router = Router();

// All host routes require authentication and business association
router.use(authenticateToken);
router.use(requireBusiness);

// GET /api/host/events - List business events
router.get('/events', async (req: AuthRequest, res) => {
  try {
    if (!req.user?.business_id) {
      return res.status(403).json({ error: 'Business association required' });
    }

    const events = await eventService.getEventsByBusiness(req.user.business_id);
    res.json({ events });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/host/events/:id - Event overview with metrics
router.get('/events/:id', async (req: AuthRequest, res) => {
  try {
    if (!req.user?.business_id) {
      return res.status(403).json({ error: 'Business association required' });
    }

    const { id } = req.params;
    const event = await eventService.getEventById(id, req.user.business_id);

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    const metrics = await analyticsService.getEventMetrics(id, req.user.business_id);
    const ticketTypes = await eventService.getTicketTypesByEvent(id);

    res.json({
      event,
      metrics: metrics || {
        event_id: id,
        tickets_sold: 0,
        revenue_cents: 0,
        scans_count: 0,
      },
      ticket_types: ticketTypes,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/host/events/:id/attendees - Attendee list
router.get('/events/:id/attendees', async (req: AuthRequest, res) => {
  try {
    if (!req.user?.business_id) {
      return res.status(403).json({ error: 'Business association required' });
    }

    const { id } = req.params;
    const { search } = req.query;

    // Verify event belongs to business
    const event = await eventService.getEventById(id, req.user.business_id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    let attendees = await analyticsService.getAttendeesByEvent(id, req.user.business_id);

    // Apply search filter if provided
    if (search && typeof search === 'string') {
      const searchLower = search.toLowerCase();
      attendees = attendees.filter(
        (a: any) =>
          a.first_name?.toLowerCase().includes(searchLower) ||
          a.last_name?.toLowerCase().includes(searchLower) ||
          a.email?.toLowerCase().includes(searchLower) ||
          a.phone?.includes(search)
      );
    }

    res.json({ attendees });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/host/events - Create event
router.post('/events', async (req: AuthRequest, res) => {
  try {
    if (!req.user?.business_id) {
      return res.status(403).json({ error: 'Business association required' });
    }

    const { title, description, location, start_time, end_time, status, metadata } = req.body;

    if (!title || !start_time) {
      return res.status(400).json({ error: 'Title and start_time are required' });
    }

    const event = await eventService.createEvent(req.user.business_id, {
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

// PUT /api/host/events/:id - Update event
router.put('/events/:id', async (req: AuthRequest, res) => {
  try {
    if (!req.user?.business_id) {
      return res.status(403).json({ error: 'Business association required' });
    }

    const { id } = req.params;
    const updates: any = {};

    if (req.body.title) updates.title = req.body.title;
    if (req.body.description !== undefined) updates.description = req.body.description;
    if (req.body.location !== undefined) updates.location = req.body.location;
    if (req.body.start_time) updates.start_time = new Date(req.body.start_time);
    if (req.body.end_time !== undefined) {
      updates.end_time = req.body.end_time ? new Date(req.body.end_time) : null;
    }
    if (req.body.status) updates.status = req.body.status;

    const event = await eventService.updateEvent(id, req.user.business_id, updates);
    res.json({ event });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/host/events/:id/ticket-types - Add ticket types
router.post('/events/:id/ticket-types', async (req: AuthRequest, res) => {
  try {
    if (!req.user?.business_id) {
      return res.status(403).json({ error: 'Business association required' });
    }

    const { id } = req.params;
    const { name, price_cents, quantity_total, sale_start, sale_end } = req.body;

    // Verify event belongs to business
    const event = await eventService.getEventById(id, req.user.business_id);
    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    if (!name || !price_cents) {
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

// GET /api/host/metrics - Business-level metrics
router.get('/metrics', async (req: AuthRequest, res) => {
  try {
    if (!req.user?.business_id) {
      return res.status(403).json({ error: 'Business association required' });
    }

    const metrics = await analyticsService.getBusinessMetrics(req.user.business_id);
    res.json(metrics);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/host/events/:id - Delete event
router.delete('/events/:id', async (req: AuthRequest, res) => {
  try {
    if (!req.user?.business_id) {
      return res.status(403).json({ error: 'Business association required' });
    }

    const { id } = req.params;
    await eventService.deleteEvent(id, req.user.business_id);
    res.json({ message: 'Event deleted successfully' });
  } catch (error: any) {
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: error.message });
  }
});

// GET /api/host/me - Get current user info
router.get('/me', async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    res.json({
      user: {
        id: req.user.id,
        email: req.user.email,
        business_id: req.user.business_id,
        role: req.user.role,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/host/upload-image - Upload event cover image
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

export default router;

