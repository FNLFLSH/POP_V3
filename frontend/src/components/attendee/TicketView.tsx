import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import api from '../../utils/api';
import './TicketView.css';

export default function TicketView() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ticketId) return;

    api
      .get(`/api/tickets/${ticketId}`)
      .then((res) => {
        setTicket(res.data);
      })
      .catch((err) => {
        setError(err.response?.data?.error || 'Failed to load ticket');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [ticketId]);

  if (loading) {
    return (
      <div className="ticket-view">
        <div className="loading">Loading ticket...</div>
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="ticket-view">
        <div className="error">{error || 'Ticket not found'}</div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'valid':
        return '#4caf50';
      case 'used':
        return '#2196f3';
      case 'refunded':
        return '#ff9800';
      case 'cancelled':
        return '#f44336';
      default:
        return '#666';
    }
  };

  return (
    <div className="ticket-view">
      <div className="ticket-container">
        <div className="ticket-header">
          <h1>Ticket</h1>
        </div>

        <div className="qr-section">
          <QRCodeSVG value={ticket.ticket.qr_code} size={280} />
        </div>

        <div className="ticket-info">
          <div className="info-row">
            <span className="info-label">Name</span>
            <span className="info-value">
              {ticket.attendee.first_name} {ticket.attendee.last_name}
            </span>
          </div>
          <div className="info-row">
            <span className="info-label">Ticket</span>
            <span className="info-value">{ticket.ticket_type.name}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Ticket ID</span>
            <span className="info-value ticket-id">POP-{ticket.ticket.id.slice(0, 8).toUpperCase()}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Status</span>
            <span
              className="info-value status-badge"
              style={{ color: getStatusColor(ticket.ticket.status) }}
            >
              {ticket.ticket.status.charAt(0).toUpperCase() + ticket.ticket.status.slice(1)}
            </span>
          </div>
        </div>

        <div className="event-info">
          <h2>{ticket.event.title}</h2>
          {ticket.event.location && <p className="event-location">{ticket.event.location}</p>}
          <p className="event-time">
            {new Date(ticket.event.start_time).toLocaleString()}
          </p>
        </div>

        <button className="show-entrance-btn">Show at Entrance</button>
      </div>
    </div>
  );
}

