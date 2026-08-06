import { Queue, Worker } from 'bullmq';
import { ENV } from '../config/env';
import { redisClient } from '../config/redis';

// Determine if we are using mock redis client
const isMockRedis = () => typeof redisClient.setEx !== 'function' || redisClient.constructor.name.includes('Mock') || (redisClient as any).isMock;

let receiptQueue: any;
let inventoryQueue: any;

const localProcessors: Record<string, (data: any) => Promise<void>> = {
  'print-receipt': async (data) => {
    console.log(`[Local Queue Processor] Printing receipt in background for bill: ${data.billNumber}`);
  },
  'sync-inventory': async (data) => {
    console.log(`[Local Queue Processor] Syncing recipe stocks in background:`, data);
  }
};

export const queueService = {
  init() {
    if (isMockRedis()) {
      console.log('[Queue Service] Redis is not active. Using in-memory fallback queue processor.');
      return;
    }

    try {
      const redisUrlObj = new URL(ENV.REDIS_URL);
      const redisOptions = {
        connection: {
          host: redisUrlObj.hostname,
          port: Number(redisUrlObj.port || 6379),
        }
      };

      receiptQueue = new Queue('receipt-printing', redisOptions);
      inventoryQueue = new Queue('inventory-sync', redisOptions);

      new Worker('receipt-printing', async (job) => {
        const handler = localProcessors['print-receipt'];
        if (handler) await handler(job.data);
      }, redisOptions);

      new Worker('inventory-sync', async (job) => {
        const handler = localProcessors['sync-inventory'];
        if (handler) await handler(job.data);
      }, redisOptions);

      console.log('[Queue Service] BullMQ queues and workers initialized successfully on Redis.');
    } catch (e) {
      console.warn('[Queue Service] Failed to initialize BullMQ queues, fallback to local async execution.', e);
    }
  },

  async addReceiptPrintJob(data: { billNumber: string; content?: string }) {
    if (!receiptQueue) {
      setImmediate(async () => {
        try {
          await localProcessors['print-receipt'](data);
        } catch (err) {
          console.error('[Local Queue Processor] Failed to process print receipt job:', err);
        }
      });
      return;
    }
    await receiptQueue.add('print', data);
  },

  async addInventorySyncJob(data: { restaurantId: string; branchId: string; updates: any }) {
    if (!inventoryQueue) {
      setImmediate(async () => {
        try {
          await localProcessors['sync-inventory'](data);
        } catch (err) {
          console.error('[Local Queue Processor] Failed to process inventory sync job:', err);
        }
      });
      return;
    }
    await inventoryQueue.add('sync', data);
  }
};
export default queueService;
