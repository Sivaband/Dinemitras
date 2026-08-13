/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PaymentSettings } from '../../domain/payment/models';
import { IPaymentSettingsRepository } from '../../domain/payment/repositories';
import { initDB } from '../../services/indexedDB';

export class PaymentSettingsRepository implements IPaymentSettingsRepository {
  async get(restaurantId: string): Promise<PaymentSettings | null> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('restaurant_payment_settings', 'readonly');
      const store = transaction.objectStore('restaurant_payment_settings');
      const request = store.get(restaurantId);

      request.onsuccess = () => {
        resolve(request.result || null);
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }

  async save(settings: PaymentSettings): Promise<void> {
    const db = await initDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('restaurant_payment_settings', 'readwrite');
      const store = transaction.objectStore('restaurant_payment_settings');
      const request = store.put(settings);

      request.onsuccess = () => {
        resolve();
      };
      request.onerror = () => {
        reject(request.error);
      };
    });
  }
}
