// Staffing suggestions service
// Recommends staffing levels based on event parameters

export interface StaffingSuggestionRequest {
  eventType: string;
  expectedAttendance: number;
  duration: number; // in hours
  zones: string[]; // Zone types
  assets: string[]; // Asset types
}

export interface StaffingRole {
  role: string;
  count: number;
  reasoning: string;
  responsibilities: string[];
}

export interface StaffingSuggestionResponse {
  roles: StaffingRole[];
  totalStaff: number;
}

export class StaffingSuggestionsService {
  async suggestStaffing(request: StaffingSuggestionRequest): Promise<StaffingSuggestionResponse> {
    const roles: StaffingRole[] = [];
    const attendance = request.expectedAttendance;
    const duration = request.duration;
    const hasBar = request.assets.includes('bar') || request.zones.includes('bar');
    const hasStage = request.assets.includes('stage') || request.zones.includes('stage');
    const hasVendor = request.assets.includes('vendorBooth') || request.zones.includes('vendor');
    
    // Entry/Exit staff
    const entryStaff = Math.max(1, Math.ceil(attendance / 300));
    roles.push({
      role: 'Ticket Scanner',
      count: entryStaff,
      reasoning: `1 scanner per 300 attendees for efficient entry`,
      responsibilities: ['Scan tickets', 'Verify entry', 'Direct attendees'],
    });
    
    // Security
    if (attendance > 100) {
      const securityCount = Math.max(1, Math.ceil(attendance / 200));
      roles.push({
        role: 'Security',
        count: securityCount,
        reasoning: `1 security per 200 attendees for safety`,
        responsibilities: ['Monitor crowd', 'Handle incidents', 'Coordinate with staff'],
      });
    }
    
    // Bar staff
    if (hasBar) {
      const barStaff = Math.max(1, Math.ceil(attendance / 100));
      roles.push({
        role: 'Bartender',
        count: barStaff,
        reasoning: `1 bartender per 100 attendees for efficient service`,
        responsibilities: ['Serve drinks', 'Manage inventory', 'Process payments'],
      });
    }
    
    // Stage management
    if (hasStage) {
      roles.push({
        role: 'Stage Manager',
        count: 1,
        reasoning: `Required for stage coordination`,
        responsibilities: ['Coordinate performances', 'Manage artist queue', 'Handle technical issues'],
      });
    }
    
    // Vendor management
    if (hasVendor) {
      const vendorStaff = Math.ceil(request.assets.filter(a => a === 'vendorBooth').length / 2);
      if (vendorStaff > 0) {
        roles.push({
          role: 'Vendor Coordinator',
          count: vendorStaff,
          reasoning: `1 coordinator per 2 vendor booths`,
          responsibilities: ['Coordinate vendors', 'Handle payments', 'Manage inventory'],
        });
      }
    }
    
    // General staff
    if (attendance > 200) {
      roles.push({
        role: 'General Staff',
        count: Math.ceil(attendance / 150),
        reasoning: `General assistance for large events`,
        responsibilities: ['Assist attendees', 'Answer questions', 'Coordinate logistics'],
      });
    }
    
    const totalStaff = roles.reduce((sum, role) => sum + role.count, 0);
    
    return {
      roles,
      totalStaff,
    };
  }
}

export default new StaffingSuggestionsService();

