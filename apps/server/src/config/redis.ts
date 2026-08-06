import { createClient } from 'redis';
import { ENV } from './env';

class MockRedisClient {
  public isMock = true;
  private store = new Map<string, string>();

  async get(key: string) {
    return this.store.get(key) || null;
  }

  async set(key: string, value: string) {
    this.store.set(key, value);
    return 'OK';
  }

  async setEx(key: string, seconds: number, value: string) {
    this.store.set(key, value);
    setTimeout(() => this.store.delete(key), seconds * 1000);
    return 'OK';
  }

  async del(key: string) {
    return this.store.delete(key) ? 1 : 0;
  }

  async connect() {}
  on() {}
}

let activeClient: any = new MockRedisClient();

export const redisClient = new Proxy({} as any, {
  get(target, prop, receiver) {
    if (prop === 'constructor') {
      return activeClient.constructor;
    }
    const value = Reflect.get(activeClient, prop, receiver);
    if (typeof value === 'function') {
      return value.bind(activeClient);
    }
    return value;
  },
  getPrototypeOf() {
    return Reflect.getPrototypeOf(activeClient);
  }
});

let initializationPromise: Promise<void> | null = null;

export async function initializeRedis() {
  if (initializationPromise) return initializationPromise;

  initializationPromise = (async () => {
    try {
      const realClient = createClient({
        url: ENV.REDIS_URL,
        socket: {
          reconnectStrategy: (retries) => {
            // Return false to stop reconnecting immediately if connection fails in dev
            return false;
          }
        }
      });

      realClient.on('error', (err: any) => {
        // Only log errors if we are currently active and using the real client
        if (!activeClient.isMock) {
          console.error('Redis Client Error', err);
        }
      });

      await realClient.connect();
      activeClient = realClient;
    } catch (err) {
      console.warn('[Redis] Connection failed or Redis is not running. Using fallback in-memory cache.');
      activeClient = new MockRedisClient();
    }
  })();

  return initializationPromise;
}

// Start connection attempt immediately
initializeRedis();

function createMockRedis() {
  return new MockRedisClient();
}

export { createMockRedis };

