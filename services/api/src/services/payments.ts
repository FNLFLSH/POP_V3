import Stripe from 'stripe';
import pool from '../db/connection.js';
import ticketService from './tickets.js';
import { updateEventMetrics, logActivity } from './analytics.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2023-10-16',
});

const FEE_PERCENTAGE = 0.029; // 2.9%
const FEE_FIXED_CENTS = 30; // $0.30

export interface Payment {
  id: string;
  ticket_id: string;
  provider: string;
  provider_reference: string;
  amount_cents: number;
  currency: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  metadata?: any;
  created_at: Date;
}

export class PaymentService {
  calculateFees(amountCents: number): { feeCents: number; totalCents: number } {
    const feeCents = Math.round(amountCents * FEE_PERCENTAGE + FEE_FIXED_CENTS);
    const totalCents = amountCents + feeCents;
    return { feeCents, totalCents };
  }

  async createPaymentIntent(
    ticketIds: string[],
    amountCents: number
  ): Promise<Stripe.PaymentIntent> {
    const { totalCents } = this.calculateFees(amountCents);

    const paymentIntent = await stripe.paymentIntents.create({
      amount: totalCents,
      currency: 'usd',
      metadata: {
        ticket_ids: JSON.stringify(ticketIds),
      },
    });

    // Create payment records
    for (const ticketId of ticketIds) {
      await pool.query(
        `INSERT INTO payments (ticket_id, provider, provider_reference, amount_cents, currency, status, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          ticketId,
          'stripe',
          paymentIntent.id,
          amountCents,
          'USD',
          'pending',
          JSON.stringify({ payment_intent_id: paymentIntent.id }),
        ]
      );
    }

    return paymentIntent;
  }

  async handleWebhook(event: Stripe.Event): Promise<void> {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      switch (event.type) {
        case 'payment_intent.succeeded':
          await this.handlePaymentSuccess(event.data.object as Stripe.PaymentIntent);
          break;
        case 'payment_intent.payment_failed':
          await this.handlePaymentFailure(event.data.object as Stripe.PaymentIntent);
          break;
        default:
          console.log(`Unhandled event type: ${event.type}`);
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  private async handlePaymentSuccess(paymentIntent: Stripe.PaymentIntent): Promise<void> {
    const ticketIds = JSON.parse(paymentIntent.metadata.ticket_ids || '[]') as string[];

    for (const ticketId of ticketIds) {
      // Update payment status
      await pool.query(
        `UPDATE payments 
         SET status = 'paid' 
         WHERE provider_reference = $1 AND ticket_id = $2`,
        [paymentIntent.id, ticketId]
      );

      // Get ticket to update event metrics
      const ticket = await ticketService.getTicketById(ticketId);
      if (ticket) {
        // Get ticket type for price
        const ticketTypeResult = await pool.query(
          'SELECT price_cents FROM ticket_types WHERE id = $1',
          [ticket.ticket_type_id]
        );

        if (ticketTypeResult.rows.length > 0) {
          const priceCents = ticketTypeResult.rows[0].price_cents;

          // Update event metrics
          await updateEventMetrics(ticket.event_id, 1, priceCents, 0);

          // Log activity
          await logActivity(
            'payment_completed',
            'ticket',
            ticketId,
            { amount_cents: priceCents, payment_intent_id: paymentIntent.id }
          );
        }
      }
    }
  }

  private async handlePaymentFailure(paymentIntent: Stripe.PaymentIntent): Promise<void> {
    const ticketIds = JSON.parse(paymentIntent.metadata.ticket_ids || '[]') as string[];

    for (const ticketId of ticketIds) {
      await pool.query(
        `UPDATE payments 
         SET status = 'failed' 
         WHERE provider_reference = $1 AND ticket_id = $2`,
        [paymentIntent.id, ticketId]
      );

      // Mark tickets as cancelled
      await ticketService.updateTicketStatus(ticketId, 'cancelled');

      await logActivity(
        'payment_failed',
        'ticket',
        ticketId,
        { payment_intent_id: paymentIntent.id }
      );
    }
  }

  async refundPayment(ticketId: string, amountCents?: number): Promise<Stripe.Refund> {
    const paymentResult = await pool.query(
      `SELECT provider_reference, amount_cents 
       FROM payments 
       WHERE ticket_id = $1 AND status = 'paid' 
       ORDER BY created_at DESC 
       LIMIT 1`,
      [ticketId]
    );

    if (paymentResult.rows.length === 0) {
      throw new Error('Payment not found');
    }

    const payment = paymentResult.rows[0];
    const refundAmount = amountCents || payment.amount_cents;

    const refund = await stripe.refunds.create({
      payment_intent: payment.provider_reference,
      amount: refundAmount,
    });

    // Update payment status
    await pool.query(
      `UPDATE payments 
       SET status = 'refunded', metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{refund_id}', $1::jsonb)
       WHERE ticket_id = $2`,
      [JSON.stringify(refund.id), ticketId]
    );

    // Update ticket status
    await ticketService.updateTicketStatus(ticketId, 'refunded');

    // Update event metrics (subtract)
    const ticket = await ticketService.getTicketById(ticketId);
    if (ticket) {
      const ticketTypeResult = await pool.query(
        'SELECT price_cents FROM ticket_types WHERE id = $1',
        [ticket.ticket_type_id]
      );

      if (ticketTypeResult.rows.length > 0) {
        const priceCents = ticketTypeResult.rows[0].price_cents;
        await updateEventMetrics(ticket.event_id, -1, -priceCents, 0);
      }
    }

    await logActivity(
      'refund_issued',
      'ticket',
      ticketId,
      { refund_id: refund.id, amount_cents: refundAmount }
    );

    return refund;
  }
}

export default new PaymentService();

