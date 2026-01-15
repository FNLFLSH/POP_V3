import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import './EventLanding.css';

interface TicketType {
  id: string;
  name: string;
  price_cents: number;
  quantity_available: number | null;
}

interface Event {
  id: string;
  title: string;
  description?: string;
  location?: string;
  start_time: string;
  end_time?: string;
  metadata?: {
    cover_image_url?: string;
    colors?: {
      primary: string;
      secondary: string;
      accent: string;
    };
  };
}

export default function EventLanding() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const [event, setEvent] = useState<Event | null>(null);
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;

    api
      .get(`/api/events/${eventId}`)
      .then((res) => {
        setEvent(res.data.event);
        setTicketTypes(res.data.ticket_types);
      })
      .catch((err) => {
        setError(err.response?.data?.error || 'Failed to load event');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [eventId]);

  const updateQuantity = (ticketTypeId: string, delta: number) => {
    setQuantities((prev) => {
      const current = prev[ticketTypeId] || 0;
      const ticketType = ticketTypes.find((tt) => tt.id === ticketTypeId);
      const max = ticketType?.quantity_available ?? Infinity;
      const newQuantity = Math.max(0, Math.min(current + delta, max));
      return { ...prev, [ticketTypeId]: newQuantity };
    });
  };

  const getTotalQuantity = () => {
    return Object.values(quantities).reduce((sum, qty) => sum + qty, 0);
  };

  const handleBuyTickets = () => {
    const selectedTickets = ticketTypes.filter((tt) => (quantities[tt.id] || 0) > 0);
    if (selectedTickets.length === 0) return;

    // For MVP, navigate to checkout with first ticket type
    // In production, handle multiple ticket types
    const firstTicket = selectedTickets[0];
    navigate(`/checkout/${eventId}`, {
      state: {
        ticketTypeId: firstTicket.id,
        quantity: quantities[firstTicket.id],
      },
    });
  };

  if (loading) {
    return (
      <div className="event-landing">
        <div className="loading">Loading event...</div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="event-landing">
        <div className="error">{error || 'Event not found'}</div>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  // Get colors and style from metadata or use defaults
  const colors = event.metadata?.colors || {
    primary: '#ff006e',
    secondary: '#8338ec',
    accent: '#3a86ff',
  };
  const style = event.metadata?.style || 'gradient';

  const coverImageUrl = event.metadata?.cover_image_url;

  const hexToRgba = (hex: string, alpha: number) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const getBackgroundStyle = () => {
    switch (style) {
      case 'gradient':
        return {
          background: `linear-gradient(135deg, ${hexToRgba(colors.primary, 0.08)} 0%, ${hexToRgba(colors.secondary, 0.08)} 50%, ${hexToRgba(colors.accent, 0.08)} 100%)`,
        };
      case 'solid':
        return {
          background: hexToRgba(colors.primary, 0.12),
        };
      case 'wave':
        return {
          background: `repeating-linear-gradient(45deg, ${hexToRgba(colors.primary, 0.06)}, ${hexToRgba(colors.primary, 0.06)} 20px, ${hexToRgba(colors.secondary, 0.06)} 20px, ${hexToRgba(colors.secondary, 0.06)} 40px)`,
        };
      default:
        return {
          background: `linear-gradient(135deg, ${hexToRgba(colors.primary, 0.08)} 0%, ${hexToRgba(colors.secondary, 0.08)} 50%, ${hexToRgba(colors.accent, 0.08)} 100%)`,
        };
    }
  };

  return (
    <div
      className={`event-landing event-style-${style}`}
      style={{
        '--color-primary': colors.primary,
        '--color-secondary': colors.secondary,
        '--color-accent': colors.accent,
        ...getBackgroundStyle(),
      } as React.CSSProperties}
    >
      <div
        className="event-image"
        style={
          coverImageUrl
            ? {
                backgroundImage: `url(${coverImageUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : {}
        }
      >
        {coverImageUrl ? (
          <div className="image-overlay" />
        ) : (
          <div className="image-placeholder">Event Image</div>
        )}
      </div>

      <div className="event-content">
        <h1 className="event-title">{event.title}</h1>

        <div className="event-details">
          <div className="detail-item">
            <span className="detail-label">Date</span>
            <span className="detail-value">{formatDate(event.start_time)}</span>
          </div>
          <div className="detail-item">
            <span className="detail-label">Time</span>
            <span className="detail-value">{formatTime(event.start_time)}</span>
          </div>
          {event.location && (
            <div className="detail-item">
              <span className="detail-label">Location</span>
              <span className="detail-value">{event.location}</span>
            </div>
          )}
        </div>

        {event.description && (
          <div className="event-description">
            <p>{event.description}</p>
          </div>
        )}

        <div className="divider" />

        <div className="ticket-options">
          <h2>Ticket Options</h2>
          {ticketTypes.map((ticketType) => {
            const quantity = quantities[ticketType.id] || 0;
            const available = ticketType.quantity_available !== null;
            const soldOut = available && ticketType.quantity_available === 0;

            return (
              <div key={ticketType.id} className={`ticket-card ${soldOut ? 'sold-out' : ''}`}>
                <div className="ticket-info">
                  <h3>{ticketType.name}</h3>
                  <div className="ticket-price">
                    ${(ticketType.price_cents / 100).toFixed(2)}
                  </div>
                </div>
                {!soldOut && (
                  <div className="quantity-selector">
                    <button
                      onClick={() => updateQuantity(ticketType.id, -1)}
                      disabled={quantity === 0}
                      className="qty-btn"
                    >
                      −
                    </button>
                    <span className="qty-value">{quantity}</span>
                    <button
                      onClick={() => updateQuantity(ticketType.id, 1)}
                      disabled={
                        available && quantity >= (ticketType.quantity_available || 0)
                      }
                      className="qty-btn"
                    >
                      +
                    </button>
                  </div>
                )}
                {soldOut && <div className="sold-out-badge">Sold Out</div>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="sticky-footer">
        <button
          onClick={handleBuyTickets}
          disabled={getTotalQuantity() === 0}
          className="buy-button"
        >
          Buy Ticket{getTotalQuantity() !== 1 ? 's' : ''} ({getTotalQuantity()})
        </button>
      </div>
    </div>
  );
}

