import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import Cropper, { Area } from 'react-easy-crop';
import api from '../../utils/api';
import { extractColorsFromFile, extractAllColorPalettesFromFile, ExtractedColors, ColorPalette } from '../../utils/colorExtractor';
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
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [endTime, setEndTime] = useState<Date | null>(null);
  const [isPaid, setIsPaid] = useState(true);
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([
    { name: 'General Admission', price_cents: 0, quantity_total: undefined },
  ]);

  // Step 2: Cover Image
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [extractedColors, setExtractedColors] = useState<ExtractedColors | null>(null);
  const [allColorPalettes, setAllColorPalettes] = useState<ColorPalette[]>([]);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedStyle, setSelectedStyle] = useState<'gradient' | 'solid'>('gradient');
  const [selectedPaletteIndex, setSelectedPaletteIndex] = useState(0);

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
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    // Don't reset croppedAreaPixels immediately - let the cropper set it
    // setCroppedAreaPixels(null);

    // Extract colors in background (don't show on this step)
    try {
      const colors = await extractColorsFromFile(file);
      setExtractedColors(colors);
      // Also extract all color palettes for carousel
      const palettes = await extractAllColorPalettesFromFile(file);
      setAllColorPalettes(palettes);
      if (palettes.length > 0) {
        setExtractedColors(palettes[0]); // Set first palette as default
      }
    } catch (error) {
      console.error('Failed to extract colors:', error);
      const defaultColors = {
        primary: '#ff006e',
        secondary: '#8338ec',
        accent: '#3a86ff',
      };
      setExtractedColors(defaultColors);
      setAllColorPalettes([defaultColors]);
    }
  };

  const onCropComplete = useCallback((_croppedArea: Area, croppedAreaPixels: Area) => {
    if (croppedAreaPixels && croppedAreaPixels.width > 0 && croppedAreaPixels.height > 0) {
      setCroppedAreaPixels(croppedAreaPixels);
    }
  }, []);

  const createImage = (url: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const image = new Image();
      image.addEventListener('load', () => resolve(image));
      image.addEventListener('error', (error) => reject(error));
      image.src = url;
    });

  const getCroppedImg = async (imageSrc: string, pixelCrop: Area): Promise<Blob> => {
    const image = await createImage(imageSrc);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('No 2d context');
    }

    // Set output size to exactly 1080 × 1920 px (9:16 vertical)
    const outputWidth = 1080;
    const outputHeight = 1920;
    canvas.width = outputWidth;
    canvas.height = outputHeight;

    // Draw the cropped image and scale it to the target size
    ctx.drawImage(
      image,
      pixelCrop.x,
      pixelCrop.y,
      pixelCrop.width,
      pixelCrop.height,
      0,
      0,
      outputWidth,
      outputHeight
    );

    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Canvas is empty'));
          return;
        }
        resolve(blob);
      }, 'image/jpeg', 0.92); // 0.92 quality for good balance
    });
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
      if (!coverImage || !coverImageUrl) {
        setError('Cover image is required');
        return;
      }
      setError(null);

      // Crop and upload image
      setLoading(true);
      try {
        // Wait a moment for cropper to initialize if needed
        let finalCropArea = croppedAreaPixels;
        if (!finalCropArea) {
          // Wait for cropper to calculate initial crop area
          await new Promise(resolve => setTimeout(resolve, 200));
          finalCropArea = croppedAreaPixels;
        }
        
        if (!finalCropArea || finalCropArea.width === 0 || finalCropArea.height === 0) {
          throw new Error('Crop area not set. Please wait for the image to load or adjust the crop.');
        }

        const croppedBlob = await getCroppedImg(coverImageUrl, finalCropArea);
        
        if (!croppedBlob) {
          throw new Error('Failed to create cropped image');
        }

        // Ensure filename has .jpg extension
        const fileName = coverImage.name.replace(/\.[^/.]+$/, '') + '.jpg';
        const croppedFile = new File([croppedBlob], fileName, { type: 'image/jpeg' });

        const formData = new FormData();
        formData.append('image', croppedFile);

        const uploadResponse = await api.post('/api/host/upload-image', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        if (!uploadResponse.data?.imageUrl) {
          throw new Error('Upload succeeded but no image URL returned');
        }

        setUploadedImageUrl(uploadResponse.data.imageUrl);
        setCurrentStep(3);
      } catch (error: any) {
        console.error('Image upload error:', error);
        const errorMessage = error.response?.data?.error || error.message || 'Failed to upload image';
        setError(errorMessage);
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
        start_time: startTime ? startTime.toISOString() : new Date().toISOString(),
        end_time: endTime ? endTime.toISOString() : undefined,
        status: 'live',
        metadata: {
          cover_image_url: uploadedImageUrl,
          colors: extractedColors,
          style: selectedStyle,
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
              <label>Event Name* </label>
              <input
                type="text"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="e.g., My First Event"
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
                <DatePicker
                  selected={startTime}
                  onChange={(date: Date | null) => setStartTime(date)}
                  showTimeSelect
                  showMonthDropdown
                  showYearDropdown
                  dropdownMode="select"
                  timeIntervals={15}
                  dateFormat="MMMM d, yyyy h:mm aa"
                  placeholderText="Select start date and time"
                  className="date-picker-input"
                  minDate={new Date()}
                  wrapperClassName="date-picker-wrapper"
                />
              </div>
              <div className="form-group">
                <label>End Date & Time</label>
                <DatePicker
                  selected={endTime}
                  onChange={(date: Date | null) => setEndTime(date)}
                  showTimeSelect
                  showMonthDropdown
                  showYearDropdown
                  dropdownMode="select"
                  timeIntervals={15}
                  dateFormat="MMMM d, yyyy h:mm aa"
                  placeholderText="Select end date and time (optional)"
                  className="date-picker-input"
                  minDate={startTime || new Date()}
                  wrapperClassName="date-picker-wrapper"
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
                    <label>Ticket Name* </label>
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
                        <label>Price ($) </label>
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
                <div className="crop-container">
                  <div className="crop-wrapper">
                    <Cropper
                      image={coverImageUrl}
                      crop={crop}
                      zoom={zoom}
                      aspect={9 / 16}
                      onCropChange={setCrop}
                      onZoomChange={setZoom}
                      onCropComplete={onCropComplete}
                      cropShape="rect"
                    />
                  </div>
                  <div className="crop-controls">
                    <div className="zoom-control">
                      <label>Zoom</label>
                      <input
                        type="range"
                        min={1}
                        max={3}
                        step={0.1}
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="zoom-slider"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCoverImage(null);
                        setCoverImageUrl(null);
                        setExtractedColors(null);
                        setCrop({ x: 0, y: 0 });
                        setZoom(1);
                        setCroppedAreaPixels(null);
                      }}
                      className="change-image-btn"
                    >
                      Change Image
                    </button>
                  </div>
                </div>
              ) : (
                <label 
                  className={`upload-label ${isDragging ? 'dragging' : ''}`}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(false);
                    const file = e.dataTransfer.files[0];
                    if (file && file.type.startsWith('image/')) {
                      handleImageUpload(file);
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(true);
                  }}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    // Only set to false if we're actually leaving the label area
                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                      setIsDragging(false);
                    }
                  }}
                >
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
                    <p className="upload-hint">Recommended: 1080×1920px (9:16 vertical) or larger</p>
                  </div>
                </label>
              )}
            </div>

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

        {/* Step 3: Preview & Style Selection */}
        {currentStep === 3 && coverImageUrl && allColorPalettes.length > 0 && (
          <div className="step-content">
            <h2>Preview & Style Selection</h2>
            <p className="step-description">
              Choose a style and see how your event will look to attendees:
            </p>

            {/* Color Palette Carousel */}
            <div className="style-selector">
              <h3>Choose Color Palette & Style</h3>
              {allColorPalettes.length > 0 && (
                <div className="color-carousel-container">
                  <button
                    className="carousel-arrow carousel-arrow-left"
                    onClick={() => setCarouselIndex(Math.max(0, carouselIndex - 1))}
                    disabled={carouselIndex === 0}
                  >
                    ←
                  </button>
                  <div className="color-carousel">
                    {allColorPalettes.slice(carouselIndex, Math.min(carouselIndex + 3, allColorPalettes.length)).map((palette, idx) => {
                      const actualIndex = carouselIndex + idx;
                      const isSelected = actualIndex === selectedPaletteIndex;
                      return (
                        <div key={actualIndex} className="color-palette-item">
                          <div className="palette-options">
                            <button
                              className={`palette-option ${isSelected && selectedStyle === 'gradient' ? 'active' : ''}`}
                              onClick={() => {
                                setSelectedPaletteIndex(actualIndex);
                                setSelectedStyle('gradient');
                                setExtractedColors(palette);
                              }}
                            >
                              <div className="style-preview gradient-preview">
                                <div className="style-gradient" style={{
                                  background: `linear-gradient(135deg, ${palette.primary} 0%, ${palette.secondary} 50%, ${palette.accent} 100%)`
                                }} />
                              </div>
                              <span>Gradient</span>
                            </button>
                            <button
                              className={`palette-option ${isSelected && selectedStyle === 'solid' ? 'active' : ''}`}
                              onClick={() => {
                                setSelectedPaletteIndex(actualIndex);
                                setSelectedStyle('solid');
                                setExtractedColors(palette);
                              }}
                            >
                              <div className="style-preview solid-preview">
                                <div className="style-solid" style={{ background: palette.primary }} />
                              </div>
                              <span>Solid</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <button
                    className="carousel-arrow carousel-arrow-right"
                    onClick={() => setCarouselIndex(Math.min(Math.max(0, allColorPalettes.length - 3), carouselIndex + 1))}
                    disabled={carouselIndex >= Math.max(0, allColorPalettes.length - 3)}
                  >
                    →
                  </button>
                </div>
              )}
            </div>

            {/* Preview */}
            <div className="preview-container">
              <h3>Preview</h3>
              <EventPreview
                event={{
                  title: eventName,
                  description,
                  location,
                  start_time: startTime ? startTime.toISOString() : new Date().toISOString(),
                  end_time: endTime ? endTime.toISOString() : undefined,
                }}
                ticketTypes={ticketTypes.map(tt => ({
                  id: '',
                  name: tt.name,
                  price_cents: isPaid ? tt.price_cents : 0,
                  quantity_available: tt.quantity_total || null,
                }))}
                coverImageUrl={coverImageUrl}
                colors={extractedColors || allColorPalettes[selectedPaletteIndex] || extractedColors}
                style={selectedStyle}
              />
            </div>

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

