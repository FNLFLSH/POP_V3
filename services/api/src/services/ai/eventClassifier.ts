// Event classifier service
// Classifies event type based on input parameters

export interface EventClassificationRequest {
  name: string;
  description?: string;
  expectedAttendance?: number;
  duration?: number;
  metadata?: Record<string, any>;
}

export interface EventClassificationResponse {
  eventType: string;
  confidence: number;
  suggestedZones: string[];
  suggestedAssets: string[];
  reasoning: string;
}

export class EventClassifierService {
  async classifyEvent(request: EventClassificationRequest): Promise<EventClassificationResponse> {
    // Phase 1: Rules-based classification
    // Future: Replace with ML model
    
    const name = request.name.toLowerCase();
    const description = (request.description || '').toLowerCase();
    const combined = `${name} ${description}`;
    
    let eventType = 'other';
    let confidence = 0.5;
    const suggestedZones: string[] = [];
    const suggestedAssets: string[] = [];
    let reasoning = '';
    
    // Classification rules
    if (combined.includes('concert') || combined.includes('music') || combined.includes('band')) {
      eventType = 'concert';
      confidence = 0.9;
      suggestedZones.push('stage', 'backstage', 'entry', 'seating', 'bar', 'restroom');
      suggestedAssets.push('stage', 'seating', 'bar', 'entryGate');
      reasoning = 'Detected music/concert keywords';
    } else if (combined.includes('conference') || combined.includes('seminar') || combined.includes('workshop')) {
      eventType = 'conference';
      confidence = 0.85;
      suggestedZones.push('stage', 'seating', 'entry', 'restroom');
      suggestedAssets.push('stage', 'seating', 'entryGate');
      reasoning = 'Detected conference/seminar keywords';
    } else if (combined.includes('festival') || combined.includes('outdoor')) {
      eventType = 'festival';
      confidence = 0.9;
      suggestedZones.push('stage', 'vendor', 'seating', 'entry', 'restroom', 'security');
      suggestedAssets.push('stage', 'vendorBooth', 'seating', 'entryGate', 'foodTruck');
      reasoning = 'Detected festival keywords';
    } else if (combined.includes('wedding') || combined.includes('reception')) {
      eventType = 'wedding';
      confidence = 0.85;
      suggestedZones.push('stage', 'seating', 'entry', 'restroom');
      suggestedAssets.push('stage', 'seating', 'bar', 'entryGate');
      reasoning = 'Detected wedding keywords';
    } else if (combined.includes('corporate') || combined.includes('business')) {
      eventType = 'corporate';
      confidence = 0.8;
      suggestedZones.push('stage', 'seating', 'entry', 'restroom');
      suggestedAssets.push('stage', 'seating', 'entryGate');
      reasoning = 'Detected corporate keywords';
    } else if (combined.includes('exhibition') || combined.includes('trade show')) {
      eventType = 'exhibition';
      confidence = 0.85;
      suggestedZones.push('vendor', 'seating', 'entry', 'restroom');
      suggestedAssets.push('vendorBooth', 'seating', 'entryGate');
      reasoning = 'Detected exhibition keywords';
    }
    
    // Adjust based on attendance
    if (request.expectedAttendance) {
      if (request.expectedAttendance > 1000) {
        suggestedZones.push('security', 'firstAid');
        suggestedAssets.push('securityPost', 'firstAid');
        reasoning += '; Large attendance detected, added security and first aid';
      }
    }
    
    return {
      eventType,
      confidence,
      suggestedZones: [...new Set(suggestedZones)], // Remove duplicates
      suggestedAssets: [...new Set(suggestedAssets)],
      reasoning,
    };
  }
}

export default new EventClassifierService();

