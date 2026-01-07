import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import api from '../../utils/api';
import { extractColorsFromFile, ExtractedColors } from '../../utils/colorExtractor';
import EventPreview from '../admin/EventPreview';
import '../admin/EventCreator.css';

interface TicketType {
  name: string;
  price_cents: number;
  quantity_total?: number;
}

export default function HostEventCreator() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Event Details
  const [eventName, setEventName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [isPaid, setIsPaid] = useState(true);
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([
    { name: 'General Admission', price_cents: 0, quantity_total: undefined },
  ]);

  // Step 2: Cover Image
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [extractedColors, setExtractedColors] = useState<ExtractedColors | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);

  // Step 4: Event Created
  const [createdEventId, setCreatedEventId] = useState<string | null>(null);
  const [eventLink, setEventLink] = useState<string | null>(null);

  const addTicketType = () => {
    setTicketTypes([...ticketTypes, { name: '', price_cents: 0, quantity_total: undefined }]);
  };

  const removeTicketType = (index: number) => {
    setTicketTypes(ticketTypes.filter((_, i) => i !== index));
  };

  const updateTicketType = (index: number, field: keyof TicketType, value: any) => {
    const updated = [...ticketTypes];
    updated[index] = { ...updated[index], [field]: value };
    setTicketTypes(updated);
  };

  const handleImageUpload = async (file: File) => {
    setCoverImage(file);
    const url = URL.createObjectURL(file);
    setCoverImageUrl(url);

    try {
      const colors = await extractColorsFromFile(file);
      setExtractedColors(colors);
    } catch (error) {
      console.error('Failed to extract colors:', error);
      setExtractedColors({
        primary: '#ff006e',
        secondary: '#8338ec',
        accent: '#3a86ff',
      });
    }
  };

  const handleNext = async () => {
    if (currentStep === 1) {
      // Validate Step 1
      if (!eventName.trim()) {
        setError('Event name is required');
        return;
      }
      if (!startTime) {
        setError('Start time is required');
        return;
      }
      if (ticketTypes.length === 0) {
        setError('At least one ticket type is required');
        return;
      }
      if (ticketTypes.some(tt => !tt.name.trim())) {
        setError('All ticket types must have a name');
        return;
      }
      if (isPaid && ticketTypes.some(tt => tt.price_cents <= 0)) {
        setError('Paid events must have ticket prices greater than 0');
        return;
      }
      setError(null);
      setCurrentStep(2);
    } else if (currentStep === 2) {
      // Validate Step 2
      if (!coverImage) {
        setError('Cover image is required');
        return;
      }
      setError(null);

      // Upload image
      setLoading(true);
      try {
        const formData = new FormData();
        formData.append('image', coverImage);

        const uploadResponse = await api.post('/api/host/upload-image', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        setUploadedImageUrl(uploadResponse.data.imageUrl);
        setCurrentStep(3);
      } catch (error: any) {
        setError(error.response?.data?.error || 'Failed to upload image');
      } finally {
        setLoading(false);
      }
    } else if (currentStep === 3) {
      // Step 3 is preview, just continue
      setCurrentStep(4);
      await createEvent();
    }
  };

  const createEvent = async () => {
    setLoading(true);
    setError(null);

    try {
      // Create event
      const eventData = {
        title: eventName,
        description: description || undefined,
        location: location || undefined,
        start_time: new Date(startTime).toISOString(),
        end_time: endTime ? new Date(endTime).toISOString() : undefined,
        status: 'live',
        metadata: {
          cover_image_url: uploadedImageUrl,
          colors: extractedColors,
        },
      };

      const eventResponse = await api.post('/api/host/events', eventData);
      const eventId = eventResponse.data.event.id;
      setCreatedEventId(eventId);

      // Create ticket types
      for (const ticketType of ticketTypes) {
        await api.post(`/api/host/events/${eventId}/ticket-types`, {
          name: ticketType.name,
          price_cents: isPaid ? ticketType.price_cents : 0,
          quantity_total: ticketType.quantity_total || undefined,
        });
      }

      // Generate event link
      const link = `${window.location.origin}/events/${eventId}`;
      setEventLink(link);
    } catch (error: any) {
      setError(error.response?.data?.error || 'Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setError(null);
    }
  };

  const handleFinish = () => {
    navigate('/host');
  };

  const copyLink = () => {
    if (eventLink) {
      navigator.clipboard.writeText(eventLink);
      alert('Link copied to clipboard!');
    }
  };

  return (
    <div className="event-creator">
      <div className="creator-container">
        <div className="step-indicator">
          <div className={`step ${currentStep >= 1 ? 'active' : ''}`}>
            <span className="step-number">1</span>
            <span className="step-label">Details</span>
          </div>
          <div className={`step ${currentStep >= 2 ? 'active' : ''}`}>
            <span className="step-number">2</span>
            <span className="step-label">Image</span>
          </div>
          <div className={`step ${currentStep >= 3 ? 'active' : ''}`}>
            <span className="step-number">3</span>
            <span className="step-label">Preview</span>
          </div>
          <div className={`step ${currentStep >= 4 ? 'active' : ''}`}>
            <span className="step-number">4</span>
            <span className="step-label">Share</span>
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}

        {/* Step 1: Event Details */}
        {currentStep === 1 && (
          <div className="step-content">
            <h2>Event Details</h2>
            <div className="form-group">
              <label>Event Name *</label>
              <input
                type="text"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="e.g., New Year's Warehouse Rave"
              />
            </div>

            <div className="form-group">
              <label>Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Tell people about your event..."
                rows={4}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Venue name or address"
                />
              </div>
              <div className="form-group">
                <label>Start Date & Time *</label>
                <input
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>End Date & Time</label>
                <input
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={isPaid}
                  onChange={(e) => setIsPaid(e.target.checked)}
                />
                <span>Paid Event</span>
              </label>
            </div>

            <div className="ticket-types-section">
              <div className="section-header">
                <h3>Ticket Types</h3>
                <button type="button" onClick={addTicketType} className="add-btn">
                  + Add Ticket Type
                </button>
              </div>

              {ticketTypes.map((ticketType, index) => (
                <div key={index} className="ticket-type-card">
                  <div className="form-group">
                    <label>Ticket Name *</label>
                    <input
                      type="text"
                      value={ticketType.name}
                      onChange={(e) => updateTicketType(index, 'name', e.target.value)}
                      placeholder="e.g., General Admission, VIP"
                    />
                  </div>
                  <div className="form-row">
                    {isPaid && (
                      <div className="form-group">
                        <label>Price ($) *</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={ticketType.price_cents / 100}
                          onChange={(e) =>
                            updateTicketType(index, 'price_cents', Math.round(parseFloat(e.target.value) * 100))
                          }
                        />
                      </div>
                    )}
                    <div className="form-group">
                      <label>Quantity (leave empty for unlimited)</label>
                      <input
                        type="number"
                        min="1"
                        value={ticketType.quantity_total || ''}
                        onChange={(e) =>
                          updateTicketType(
                            index,
                            'quantity_total',
                            e.target.value ? parseInt(e.target.value) : undefined
                          )
                        }
                      />
                    </div>
                  </div>
                  {ticketTypes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTicketType(index)}
                      className="remove-btn"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="step-actions">
              <button onClick={handleNext} className="next-btn">
                Next
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Cover Image */}
        {currentStep === 2 && (
          <div className="step-content">
            <h2>Cover Image</h2>
            <p className="step-description">
              Upload a cover image for your event. We'll extract colors to create a custom theme.
            </p>

            <div className="image-upload-area">
              {coverImageUrl ? (
                <div className="image-preview">
                  <img src={coverImageUrl} alt="Cover preview" />
                  <button
                    type="button"
                    onClick={() => {
                      setCoverImage(null);
                      setCoverImageUrl(null);
                      setExtractedColors(null);
                    }}
                    className="change-image-btn"
                  >
                    Change Image
                  </button>
                </div>
              ) : (
                <label className="upload-label">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageUpload(file);
                    }}
                    style={{ display: 'none' }}
                  />
                  <div className="upload-placeholder">
                    <span>📷</span>
                    <p>Drag & drop or click to upload</p>
                    <p className="upload-hint">Recommended: 1200x600px or larger</p>
                  </div>
                </label>
              )}
            </div>

            {extractedColors && (
              <div className="color-palette">
                <h3>Extracted Colors</h3>
                <div className="colors-display">
                  <div className="color-swatch">
                    <div
                      className="swatch"
                      style={{ backgroundColor: extractedColors.primary }}
                    />
                    <span>Primary</span>
                  </div>
                  <div className="color-swatch">
                    <div
                      className="swatch"
                      style={{ backgroundColor: extractedColors.secondary }}
                    />
                    <span>Secondary</span>
                  </div>
                  <div className="color-swatch">
                    <div
                      className="swatch"
                      style={{ backgroundColor: extractedColors.accent }}
                    />
                    <span>Accent</span>
                  </div>
                </div>
              </div>
            )}

            <div className="step-actions">
              <button onClick={handleBack} className="back-btn">
                Back
              </button>
              <button onClick={handleNext} className="next-btn" disabled={loading || !coverImage}>
                {loading ? 'Uploading...' : 'Next'}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Preview */}
        {currentStep === 3 && coverImageUrl && extractedColors && (
          <div className="step-content">
            <h2>Preview</h2>
            <p className="step-description">
              This is how your event will look to attendees:
            </p>
            <EventPreview
              event={{
                title: eventName,
                description,
                location,
                start_time: startTime,
                end_time: endTime,
              }}
              ticketTypes={ticketTypes.map(tt => ({
                id: '',
                name: tt.name,
                price_cents: isPaid ? tt.price_cents : 0,
                quantity_available: tt.quantity_total || null,
              }))}
              coverImageUrl={coverImageUrl}
              colors={extractedColors}
            />
            <div className="step-actions">
              <button onClick={handleBack} className="back-btn">
                Back
              </button>
              <button onClick={handleNext} className="next-btn" disabled={loading}>
                {loading ? 'Creating...' : 'Continue'}
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Share */}
        {currentStep === 4 && eventLink && (
          <div className="step-content">
            <h2>Event Created! 🎉</h2>
            <p className="step-description">
              Your event is live! Share it with your audience.
            </p>

            <div className="share-section">
              <div className="link-section">
                <label>Event Link</label>
                <div className="link-input-group">
                  <input type="text" value={eventLink} readOnly />
                  <button onClick={copyLink} className="copy-btn">
                    Copy
                  </button>
                </div>
              </div>

              <div className="qr-section">
                <label>QR Code</label>
                <div className="qr-code-wrapper">
                  <QRCodeSVG value={eventLink} size={200} />
                </div>
                <button
                  onClick={() => {
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');
                    // Simple download - in production, use proper QR code image generation
                    alert('QR code download feature - coming soon!');
                  }}
                  className="download-btn"
                >
                  Download QR Code
                </button>
              </div>
            </div>

            <div className="step-actions">
              <button onClick={handleFinish} className="finish-btn">
                Finish
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

