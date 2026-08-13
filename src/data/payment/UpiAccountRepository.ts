/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { UpiAccount } from '../../domain/payment/models';
import { IUpiAccountRepository } from '../../domain/payment/repositories';
import { initDB } from '../../services/indexedDB';

export class UpiAccountRepository implements IUpiAccountRepository {
  async getByRestaurant(restaurantId: string): Promise<UpiAccount[]> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('restaurant_upi_accounts', 'readonly');
      const store = transaction.objectStore('restaurant_upi_accounts');
      const index = store.index('restaurantId');
      const request = index.getAll(restaurantId);

      request.onsuccess = () => {
        resolve(request.result || []);
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async save(account: UpiAccount): Promise<void> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('restaurant_upi_accounts', 'readwrite');
      const store = transaction.objectStore('restaurant_upi_accounts');
      const request = store.put(account);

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
      const transaction = db.transaction('restaurant_upi_accounts', 'readwrite');
      const store = transaction.objectStore('restaurant_upi_accounts');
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
