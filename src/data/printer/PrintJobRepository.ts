/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { IPrintJobRepository } from '../../domain/printer/repositories';
import { PrintJob, PrintJobStatus } from '../../domain/printer/models';
import { initDB } from '../../services/indexedDB';

export class PrintJobRepository implements IPrintJobRepository {
  private readonly storeName = 'print_jobs';

  async getById(id: string): Promise<PrintJob | null> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const request = store.get(id);

      request.onsuccess = () => {
        resolve(request.result || null);
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async getByDocumentReference(documentReference: string): Promise<PrintJob | null> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('documentReference');
      const request = index.get(documentReference);

      request.onsuccess = () => {
        resolve(request.result || null);
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async getByIdempotencyKey(idempotencyKey: string): Promise<PrintJob | null> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('idempotencyKey');
      const request = index.get(idempotencyKey);

      request.onsuccess = () => {
        resolve(request.result || null);
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async getPendingJobs(cashierId: string): Promise<PrintJob[]> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('cashierId');
      const request = index.getAll(cashierId);

      request.onsuccess = () => {
        const jobs: PrintJob[] = request.result || [];
        resolve(jobs.filter((j) => j.status === PrintJobStatus.pending));
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async getAllPendingJobs(): Promise<PrintJob[]> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('status');
      const request = index.getAll(PrintJobStatus.pending);

      request.onsuccess = () => {
        resolve(request.result || []);
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async save(job: PrintJob): Promise<void> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.put(job);

      request.onsuccess = () => {
        resolve();
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async getHistory(cashierId: string, limit?: number): Promise<PrintJob[]> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('cashierId');
      const request = index.getAll(cashierId);

      request.onsuccess = () => {
        const jobs: PrintJob[] = request.result || [];
        // Sort descending by creation timestamp
        jobs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        if (limit) {
          resolve(jobs.slice(0, limit));
        } else {
          resolve(jobs);
        }
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }
}
