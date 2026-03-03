import Redis from 'ioredis';

class RedisService {
  private client: Redis | null = null;

  async connect(): Promise<void> {
    if (this.client) {
      return; // Already connected
    }

    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    this.client = new Redis(redisUrl, {
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 3,
    });

    this.client.on('error', (err) => {
      console.error('Redis Client Error:', err);
    });

    this.client.on('connect', () => {
      console.log('Redis Client Connected');
    });
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.client = null;
    }
  }

  async get(key: string): Promise<string | null> {
    if (!this.client) {
      await this.connect();
    }
    return this.client!.get(key);
  }

  async set(key: string, value: string, expirySeconds?: number): Promise<void> {
    if (!this.client) {
      await this.connect();
    }
    if (expirySeconds) {
      await this.client!.setex(key, expirySeconds, value);
    } else {
      await this.client!.set(key, value);
    }
  }

  async delete(key: string): Promise<void> {
    if (!this.client) {
      await this.connect();
    }
    await this.client!.del(key);
  }

  // Spatial state caching
  async setSpatialState(key: string, state: any): Promise<void> {
    await this.set(key, JSON.stringify(state), 3600); // 1 hour expiry
  }

  async getSpatialState(key: string): Promise<any | null> {
    const data = await this.get(key);
    if (!data) return null;
    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  }

  // WebSocket connection tracking
  async addConnection(eventId: string, socketId: string, userId: string): Promise<void> {
    const key = `ws:connections:${eventId}`;
    await this.client!.sadd(key, JSON.stringify({ socketId, userId }));
    await this.client!.expire(key, 3600);
  }

  async removeConnection(eventId: string, socketId: string): Promise<void> {
    const key = `ws:connections:${eventId}`;
    // Get all connections and filter
    const connections = await this.client!.smembers(key);
    for (const conn of connections) {
      const parsed = JSON.parse(conn);
      if (parsed.socketId === socketId) {
        await this.client!.srem(key, conn);
        break;
      }
    }
  }

  async getConnections(eventId: string): Promise<string[]> {
    const key = `ws:connections:${eventId}`;
    const connections = await this.client!.smembers(key);
    return connections.map((c) => JSON.parse(c).userId);
  }
}

export default new RedisService();

