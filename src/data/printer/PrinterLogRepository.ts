/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { IPrinterLogRepository } from '../../domain/printer/repositories';
import { PrinterLog } from '../../domain/printer/models';
import { initDB } from '../../services/indexedDB';

export class PrinterLogRepository implements IPrinterLogRepository {
  private readonly storeName = 'printer_logs';

  async add(log: Omit<PrinterLog, 'id' | 'timestamp'>): Promise<PrinterLog> {
    const db = await initDB();
    const newLog: PrinterLog = {
      ...log,
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
    };

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.put(newLog);

      request.onsuccess = () => {
        resolve(newLog);
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async getByPrinter(printerId: string, limit?: number): Promise<PrinterLog[]> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('printerId');
      const request = index.getAll(printerId);

      request.onsuccess = () => {
        const logs: PrinterLog[] = request.result || [];
        // Sort descending by timestamp
        logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        if (limit) {
          resolve(logs.slice(0, limit));
        } else {
          resolve(logs);
        }
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async getByJob(jobId: string): Promise<PrinterLog[]> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('jobId');
      const request = index.getAll(jobId);

      request.onsuccess = () => {
        const logs: PrinterLog[] = request.result || [];
        // Sort ascending by timestamp
        logs.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        resolve(logs);
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async clear(printerId: string): Promise<void> {
    const db = await initDB();
    return new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('printerId');
      const request = index.openCursor(IDBKeyRange.only(printerId));

      request.onsuccess = (event: any) => {
        const cursor = event.target.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        } else {
          resolve();
        }
      };

      request.onerror = () => {
        reject(request.error);
      };
    });
  }
}
