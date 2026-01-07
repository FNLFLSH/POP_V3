import './EventPreview.css';

interface EventPreviewProps {
  event: {
    title: string;
    description?: string;
    location?: string;
    start_time: string;
    end_time?: string;
  };
  ticketTypes: Array<{
    id: string;
    name: string;
    price_cents: number;
    quantity_available: number | null;
  }>;
  coverImageUrl: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
  };
}

export default function EventPreview({
  event,
  ticketTypes,
  coverImageUrl,
  colors,
}: EventPreviewProps) {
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

  return (
    <div
      className="event-preview"
      style={{
        '--color-primary': colors.primary,
        '--color-secondary': colors.secondary,
        '--color-accent': colors.accent,
      } as React.CSSProperties}
    >
      <div className="preview-event-image" style={{ backgroundImage: `url(${coverImageUrl})` }}>
        <div className="image-overlay" />
      </div>

      <div className="preview-event-content">
        <h1 className="preview-event-title">{event.title}</h1>

        <div className="preview-event-details">
          <div className="preview-detail-item">
            <span className="preview-detail-label">Date</span>
            <span className="preview-detail-value">{formatDate(event.start_time)}</span>
          </div>
          <div className="preview-detail-item">
            <span className="preview-detail-label">Time</span>
            <span className="preview-detail-value">{formatTime(event.start_time)}</span>
          </div>
          {event.location && (
            <div className="preview-detail-item">
              <span className="preview-detail-label">Location</span>
              <span className="preview-detail-value">{event.location}</span>
            </div>
          )}
        </div>

        {event.description && (
          <div className="preview-event-description">
            <p>{event.description}</p>
          </div>
        )}

        <div className="preview-divider" />

        <div className="preview-ticket-options">
          <h2>Ticket Options</h2>
          {ticketTypes.map((ticketType, index) => (
            <div key={index} className="preview-ticket-card">
              <div className="preview-ticket-info">
                <h3>{ticketType.name}</h3>
                <div className="preview-ticket-price">
                  ${(ticketType.price_cents / 100).toFixed(2)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="preview-sticky-footer">
        <button className="preview-buy-button">Buy Tickets</button>
      </div>
    </div>
  );
}

