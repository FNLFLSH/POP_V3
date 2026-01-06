import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import api from '../../utils/api';
import './Checkout.css';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '');

interface CheckoutState {
  ticketTypeId: string;
  quantity: number;
}

function PaymentSection({ clientSecret }: { clientSecret: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setLoading(true);
    setError(null);

    const { error: stripeError } = await stripe.confirmPayment({
      elements,
      clientSecret,
      confirmParams: {
        return_url: `${window.location.origin}/purchase-success`,
      },
    });

    if (stripeError) {
      setError(stripeError.message || 'Payment failed');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="payment-form">
      <div className="form-section">
        <h2>Payment</h2>
        <PaymentElement />
      </div>
      {error && <div className="error-message">{error}</div>}
      <button type="submit" disabled={!stripe || loading} className="pay-button">
        {loading ? 'Processing...' : 'Pay Now'}
      </button>
    </form>
  );
}

function CheckoutForm() {
  const navigate = useNavigate();
  const { eventId } = useParams<{ eventId: string }>();
  const location = useLocation();
  const state = location.state as CheckoutState;

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    sms_opt_in: false,
  });
  const [orderSummary, setOrderSummary] = useState<any>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!state?.ticketTypeId || !state?.quantity) {
      navigate(`/events/${eventId}`);
      return;
    }

    // Get ticket type info for pricing
    api
      .get(`/api/events/${eventId}`)
      .then((res) => {
        const ticketType = res.data.ticket_types.find(
          (tt: any) => tt.id === state.ticketTypeId
        );
        if (ticketType) {
          const subtotal = ticketType.price_cents * state.quantity;
          const feeCents = Math.round(subtotal * 0.029 + 30);
          const totalCents = subtotal + feeCents;
          setOrderSummary({
            amount_cents: subtotal,
            fee_cents: feeCents,
            total_cents: totalCents,
          });
        }
      })
      .catch((err) => {
        setError(err.response?.data?.error || 'Failed to load event');
      });
  }, [state, eventId, navigate]);

  const handleContinueToPayment = async () => {
    if (!formData.first_name || !formData.last_name || !formData.phone) {
      setError('Please fill in all required fields');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.post('/api/tickets/purchase', {
        event_id: eventId,
        ticket_type_id: state.ticketTypeId,
        quantity: state.quantity,
        attendee: {
          first_name: formData.first_name,
          last_name: formData.last_name,
          phone: formData.phone,
          email: formData.email || undefined,
        },
        sms_opt_in: formData.sms_opt_in,
      });

      const paymentIntentClientSecret = res.data.payment.client_secret;
      setClientSecret(paymentIntentClientSecret);

      localStorage.setItem('lastPurchase', JSON.stringify({
        id: res.data.tickets[0]?.id,
        qr_code: res.data.tickets[0]?.qr_code,
        event: { title: 'Event', start_time: new Date().toISOString() },
        ticket_type: { name: 'General' },
      }));
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to initialize payment');
    } finally {
      setLoading(false);
    }
  };

  if (!orderSummary) {
    return (
      <div className="checkout-container">
        <div className="loading">Loading checkout...</div>
      </div>
    );
  }

  if (clientSecret) {
    return (
      <div className="checkout-container">
        <h1>Checkout</h1>
        <div className="order-summary">
          <h2>Order Summary</h2>
          <div className="summary-row">
            <span>Ticket{state.quantity !== 1 ? 's' : ''}</span>
            <span>${(orderSummary.amount_cents / 100).toFixed(2)}</span>
          </div>
          <div className="summary-row">
            <span>Fees</span>
            <span>${(orderSummary.fee_cents / 100).toFixed(2)}</span>
          </div>
          <div className="summary-row total">
            <span>Total</span>
            <span>${(orderSummary.total_cents / 100).toFixed(2)}</span>
          </div>
        </div>
        <Elements stripe={stripePromise} options={{ clientSecret }} key={clientSecret}>
          <PaymentSection clientSecret={clientSecret} />
        </Elements>
      </div>
    );
  }

  return (
    <div className="checkout-container">
      <h1>Checkout</h1>
      <form className="checkout-form">
        <div className="form-section">
          <h2>Attendee Information</h2>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="first_name">
                First Name <span className="required">*</span>
              </label>
              <input
                type="text"
                id="first_name"
                required
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label htmlFor="last_name">
                Last Name <span className="required">*</span>
              </label>
              <input
                type="text"
                id="last_name"
                required
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="phone">
              Phone Number <span className="required">*</span>
            </label>
            <input
              type="tel"
              id="phone"
              required
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label htmlFor="email">Email (optional)</label>
            <input
              type="email"
              id="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
          <div className="form-group checkbox-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={formData.sms_opt_in}
                onChange={(e) => setFormData({ ...formData, sms_opt_in: e.target.checked })}
              />
              <span>
                Opt into SMS updates from POP
                <span className="checkbox-subtext">(events, drops, features)</span>
              </span>
            </label>
          </div>
        </div>

        <div className="divider" />

        <div className="order-summary">
          <h2>Order Summary</h2>
          <div className="summary-row">
            <span>Ticket{state.quantity !== 1 ? 's' : ''}</span>
            <span>${(orderSummary.amount_cents / 100).toFixed(2)}</span>
          </div>
          <div className="summary-row">
            <span>Fees</span>
            <span>${(orderSummary.fee_cents / 100).toFixed(2)}</span>
          </div>
          <div className="summary-row total">
            <span>Total</span>
            <span>${(orderSummary.total_cents / 100).toFixed(2)}</span>
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}

        <button
          type="button"
          onClick={handleContinueToPayment}
          disabled={loading}
          className="pay-button"
        >
          {loading ? 'Processing...' : 'Continue to Payment'}
        </button>
      </form>
    </div>
  );
}

export default function Checkout() {
  return (
    <div className="checkout">
      <CheckoutForm />
    </div>
  );
}
