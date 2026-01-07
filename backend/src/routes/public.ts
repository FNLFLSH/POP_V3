import { Router } from 'express';
import eventService from '../services/events.js';
import ticketService from '../services/tickets.js';
import paymentService from '../services/payments.js';
import pool from '../db/connection.js';

const router = Router();

// GET /api/events/:eventId - Event landing page
router.get('/events/:eventId', async (req, res) => {
  try {
    const { eventId } = req.params;
    const event = await eventService.getEventById(eventId);

    if (!event || event.status !== 'live') {
      return res.status(404).json({ error: 'Event not found' });
    }

    const ticketTypes = await eventService.getTicketTypesByEvent(eventId);

    res.json({
      event: {
        id: event.id,
        title: event.title,
        description: event.description,
        location: event.location,
        start_time: event.start_time,
        end_time: event.end_time,
        metadata: event.metadata,
      },
      ticket_types: ticketTypes.map(tt => ({
        id: tt.id,
        name: tt.name,
        price_cents: tt.price_cents,
        quantity_available: tt.quantity_total
          ? tt.quantity_total - tt.quantity_sold
          : null,
      })),
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/tickets/purchase - Checkout flow
router.post('/tickets/purchase', async (req, res) => {
  try {
    const {
      event_id,
      ticket_type_id,
      quantity,
      attendee,
      sms_opt_in,
    } = req.body;

    // Validate required fields
    if (!event_id || !ticket_type_id || !quantity || !attendee) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (!attendee.first_name || !attendee.last_name || !attendee.phone) {
      return res.status(400).json({ error: 'Missing attendee information' });
    }

    // Get ticket type for pricing
    const ticketTypes = await eventService.getTicketTypesByEvent(event_id);
    const ticketType = ticketTypes.find(tt => tt.id === ticket_type_id);

    if (!ticketType) {
      return res.status(404).json({ error: 'Ticket type not found' });
    }

    // Calculate total
    const subtotalCents = ticketType.price_cents * quantity;
    const { feeCents, totalCents } = paymentService.calculateFees(subtotalCents);

    // Create tickets (before payment - will be marked as cancelled if payment fails)
    const tickets = await ticketService.purchaseTickets({
      event_id,
      ticket_type_id,
      quantity,
      attendee,
      sms_opt_in: sms_opt_in || false,
      ip_address: req.ip || req.headers['x-forwarded-for'] as string,
      user_agent: req.headers['user-agent'],
    });

    // Create payment intent
    const paymentIntent = await paymentService.createPaymentIntent(
      tickets.map(t => t.id),
      subtotalCents
    );

    res.json({
      tickets: tickets.map(t => ({
        id: t.id,
        qr_code: t.qr_code,
      })),
      payment: {
        client_secret: paymentIntent.client_secret,
        amount_cents: subtotalCents,
        fee_cents: feeCents,
        total_cents: totalCents,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/tickets/:ticketId - Ticket view (QR)
router.get('/tickets/:ticketId', async (req, res) => {
  try {
    const { ticketId } = req.params;
    const ticket = await ticketService.getTicketById(ticketId);

    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    // Get event and attendee info
    const event = await eventService.getEventById(ticket.event_id);
    const attendeeResult = await pool.query(
      'SELECT * FROM attendees WHERE id = $1',
      [ticket.attendee_id]
    );
    const ticketTypeResult = await pool.query(
      'SELECT * FROM ticket_types WHERE id = $1',
      [ticket.ticket_type_id]
    );

    if (!event || attendeeResult.rows.length === 0 || ticketTypeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Related data not found' });
    }

    res.json({
      ticket: {
        id: ticket.id,
        qr_code: ticket.qr_code,
        status: ticket.status,
        purchased_at: ticket.purchased_at,
      },
      event: {
        title: event.title,
        location: event.location,
        start_time: event.start_time,
      },
      attendee: {
        first_name: attendeeResult.rows[0].first_name,
        last_name: attendeeResult.rows[0].last_name,
      },
      ticket_type: {
        name: ticketTypeResult.rows[0].name,
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/tickets/scan - Scan ticket (for event entry)
router.post('/tickets/scan', async (req, res) => {
  try {
    const { qr_code, device_id } = req.body;

    if (!qr_code) {
      return res.status(400).json({ error: 'QR code required' });
    }

    const result = await ticketService.scanTicket(qr_code, device_id);

    res.json({
      ticket: {
        id: result.ticket.id,
        status: result.ticket.status,
      },
      already_scanned: result.alreadyScanned,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

