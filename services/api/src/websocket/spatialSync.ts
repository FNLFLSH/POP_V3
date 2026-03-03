import spatialService from '../services/spatial.js';
import redisService from '../services/redis.js';

interface SpatialUpdate {
  type: 'asset' | 'zone' | 'camera';
  action: 'add' | 'update' | 'remove';
  data: any;
}

class SpatialSync {
  async handleSpatialUpdate(
    userId: string,
    businessId: string,
    eventId: string,
    type: string,
    payload: any
  ): Promise<void> {
    // Validate event access
    const config = await spatialService.getSpatialConfig(eventId, businessId);
    if (!config) {
      throw new Error('Event not found or access denied');
    }

    // Update Redis cache for real-time state
    const cacheKey = `spatial:${eventId}`;
    await redisService.setSpatialState(cacheKey, {
      ...config,
      lastUpdatedBy: userId,
      lastUpdatedAt: new Date().toISOString(),
    });

    // Persist to database (debounced - only save every N seconds)
    // This prevents excessive database writes during rapid updates
    await this.debouncedSave(eventId, businessId, payload);
  }

  private saveTimeouts: Map<string, NodeJS.Timeout> = new Map();
  private readonly SAVE_DEBOUNCE_MS = 2000; // Save after 2 seconds of inactivity

  private async debouncedSave(eventId: string, businessId: string, payload: any): Promise<void> {
    const key = `${eventId}:${businessId}`;
    
    // Clear existing timeout
    if (this.saveTimeouts.has(key)) {
      clearTimeout(this.saveTimeouts.get(key)!);
    }

    // Set new timeout
    const timeout = setTimeout(async () => {
      try {
        // Get current state from Redis
        const cacheKey = `spatial:${eventId}`;
        const cached = await redisService.getSpatialState(cacheKey);
        
        if (cached) {
          // Update database with latest state
          await spatialService.updateSpatialConfig(eventId, businessId, {
            zones: cached.zones,
            assets: cached.assets,
          });
        }
      } catch (error) {
        console.error('Error saving spatial state:', error);
      } finally {
        this.saveTimeouts.delete(key);
      }
    }, this.SAVE_DEBOUNCE_MS);

    this.saveTimeouts.set(key, timeout);
  }

  async getCurrentState(eventId: string, businessId: string): Promise<any> {
    // Try Redis first
    const cacheKey = `spatial:${eventId}`;
    const cached = await redisService.getSpatialState(cacheKey);
    
    if (cached) {
      return cached;
    }

    // Fallback to database
    const config = await spatialService.getSpatialConfig(eventId, businessId);
    if (config) {
      // Cache it
      await redisService.setSpatialState(cacheKey, config);
    }

    return config;
  }
}

export default new SpatialSync();

