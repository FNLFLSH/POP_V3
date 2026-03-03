// Inventory recommender service
// Recommends inventory items based on event type and attendance

export interface InventoryRecommendationRequest {
  eventType: string;
  expectedAttendance: number;
  duration: number; // in hours
  zones: string[]; // Zone types
  assets: string[]; // Asset types
}

export interface InventoryItem {
  name: string;
  category: string;
  quantity: number;
  unit: string;
  reasoning: string;
}

export interface InventoryRecommendationResponse {
  items: InventoryItem[];
  totalEstimatedCost?: number;
}

export class InventoryRecommenderService {
  async recommendInventory(request: InventoryRecommendationRequest): Promise<InventoryRecommendationResponse> {
    const items: InventoryItem[] = [];
    
    const attendance = request.expectedAttendance;
    const duration = request.duration;
    const hasBar = request.assets.includes('bar') || request.zones.includes('bar');
    const hasVendor = request.assets.includes('vendorBooth') || request.zones.includes('vendor');
    
    // Base recommendations
    if (hasBar) {
      // Bar inventory
      const drinksPerPerson = 2; // per hour
      const totalDrinks = Math.ceil(attendance * duration * drinksPerPerson * 0.7); // 70% drink
      
      items.push({
        name: 'Beer (bottles)',
        category: 'Beverages',
        quantity: Math.ceil(totalDrinks * 0.4),
        unit: 'bottles',
        reasoning: `Based on ${attendance} attendees over ${duration} hours`,
      });
      
      items.push({
        name: 'Wine (bottles)',
        category: 'Beverages',
        quantity: Math.ceil(totalDrinks * 0.2),
        unit: 'bottles',
        reasoning: `Based on ${attendance} attendees over ${duration} hours`,
      });
      
      items.push({
        name: 'Soft drinks',
        category: 'Beverages',
        quantity: Math.ceil(totalDrinks * 0.4),
        unit: 'cans',
        reasoning: `Based on ${attendance} attendees over ${duration} hours`,
      });
    }
    
    // Food recommendations
    if (hasVendor || request.eventType === 'festival') {
      items.push({
        name: 'Food vendors',
        category: 'Food',
        quantity: Math.ceil(attendance / 200), // 1 vendor per 200 people
        unit: 'vendors',
        reasoning: `Recommended ${Math.ceil(attendance / 200)} food vendors for ${attendance} attendees`,
      });
    }
    
    // Safety items
    items.push({
      name: 'First aid kits',
      category: 'Safety',
      quantity: Math.max(1, Math.ceil(attendance / 500)),
      unit: 'kits',
      reasoning: `1 kit per 500 attendees`,
    });
    
    // Restroom supplies
    if (request.zones.includes('restroom')) {
      items.push({
        name: 'Toilet paper',
        category: 'Supplies',
        quantity: Math.ceil(attendance * duration * 0.1),
        unit: 'rolls',
        reasoning: `Based on ${attendance} attendees over ${duration} hours`,
      });
    }
    
    return {
      items,
    };
  }
}

export default new InventoryRecommenderService();

