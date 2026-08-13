/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { IPrinterRepository } from '../../domain/printer/repositories';
import { PrinterSettings, PrinterRole } from '../../domain/printer/models';
import { initDB } from '../../services/indexedDB';

export class PrinterRepository implements IPrinterRepository {
  private readonly storeName = 'printer_settings';

  async getById(id: string): Promise<PrinterSettings | null> {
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

  async getByCashierAndTerminal(cashierId: string, terminalId: string): Promise<PrinterSettings[]> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readonly');
      const store = transaction.objectStore(this.storeName);
      const index = store.index('cashierId_terminalId');
      // In IndexedDB, array keys require IDBKeyRange.only([cashierId, terminalId])
      const request = index.getAll(IDBKeyRange.only([cashierId, terminalId]));

      request.onsuccess = () => {
        resolve(request.result || []);
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async getActiveByRole(cashierId: string, terminalId: string, role: PrinterRole): Promise<PrinterSettings | null> {
    const settings = await this.getByCashierAndTerminal(cashierId, terminalId);
    // Filter active and matching role
    const active = settings.find((s) => s.printerRole === role && s.enabled);
    return active || null;
  }

  async save(settings: PrinterSettings): Promise<void> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.put(settings);

      request.onsuccess = () => {
        resolve();
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async delete(id: string): Promise<void> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.storeName, 'readwrite');
      const store = transaction.objectStore(this.storeName);
      const request = store.delete(id);

      request.onsuccess = () => {
        resolve();
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }
}
