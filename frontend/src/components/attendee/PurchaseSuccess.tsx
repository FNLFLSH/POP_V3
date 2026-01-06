import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import api from '../../utils/api';
import './PurchaseSuccess.css';

export default function PurchaseSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const paymentIntentId = searchParams.get('payment_intent');
    // In a real app, you'd fetch ticket data based on payment intent
    // For MVP, we'll use a mock or fetch from localStorage
    const ticketData = localStorage.getItem('lastPurchase');
    if (ticketData) {
      setTicket(JSON.parse(ticketData));
    }
    setLoading(false);
  }, [searchParams]);

  if (loading) {
    return (
      <div className="purchase-success">
        <div className="loading">Loading your ticket...</div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="purchase-success">
        <div className="error">Ticket not found</div>
      </div>
    );
  }

  return (
    <div className="purchase-success">
      <div className="success-container">
        <div className="success-header">
          <div className="success-icon">🎉</div>
          <h1>You're In!</h1>
        </div>

        <div className="qr-section">
          <div className="qr-code-wrapper">
            <QRCodeSVG value={ticket.qr_code} size={200} />
          </div>
        </div>

        <div className="ticket-details">
          <h2>{ticket.event?.title || 'Event'}</h2>
          <div className="detail-row">
            <span className="detail-label">Date</span>
            <span className="detail-value">
              {ticket.event?.start_time
                ? new Date(ticket.event.start_time).toLocaleDateString()
                : 'TBD'}
            </span>
          </div>
          {ticket.event?.location && (
            <div className="detail-row">
              <span className="detail-label">Location</span>
              <span className="detail-value">{ticket.event.location}</span>
            </div>
          )}
          <div className="detail-row">
            <span className="detail-label">Ticket Type</span>
            <span className="detail-value">{ticket.ticket_type?.name || 'General'}</span>
          </div>
        </div>

        <div className="action-buttons">
          <button
            onClick={() => navigate(`/tickets/${ticket.id}`)}
            className="view-ticket-btn"
          >
            View Ticket
          </button>
          <button className="add-wallet-btn">Add to Wallet</button>
        </div>
      </div>
    </div>
  );
}

