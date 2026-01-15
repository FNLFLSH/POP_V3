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
  style?: 'gradient' | 'solid' | 'wave';
}

export default function EventPreview({
  event,
  ticketTypes,
  coverImageUrl,
  colors,
  style = 'gradient',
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

  const getOverlayStyle = () => {
    switch (style) {
      case 'gradient':
        return {
          background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 50%, ${colors.accent} 100%)`,
          opacity: 0.3,
          mixBlendMode: 'overlay' as const,
        };
      case 'solid':
        return {
          background: colors.primary,
          opacity: 0.4,
          mixBlendMode: 'multiply' as const,
        };
      case 'wave':
        return {
          background: `repeating-linear-gradient(45deg, ${colors.primary}, ${colors.primary} 10px, ${colors.secondary} 10px, ${colors.secondary} 20px)`,
          opacity: 0.25,
          mixBlendMode: 'overlay' as const,
        };
      default:
        return {
          background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.secondary} 50%, ${colors.accent} 100%)`,
          opacity: 0.3,
          mixBlendMode: 'overlay' as const,
        };
    }
  };

  return (
    <div
      className={`event-preview preview-style-${style}`}
      style={{
        '--color-primary': colors.primary,
        '--color-secondary': colors.secondary,
        '--color-accent': colors.accent,
        ...getBackgroundStyle(),
      } as React.CSSProperties}
    >
      <div className="preview-event-image" style={{ backgroundImage: `url(${coverImageUrl})` }}>
        <div className="image-overlay" style={getOverlayStyle()} />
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

