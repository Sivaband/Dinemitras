/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PaymentSettings, UpiAccount } from './models';

export interface IPaymentSettingsRepository {
  get(restaurantId: string): Promise<PaymentSettings | null>;
  save(settings: PaymentSettings): Promise<void>;
}

export interface IUpiAccountRepository {
  getByRestaurant(restaurantId: string): Promise<UpiAccount[]>;
  save(account: UpiAccount): Promise<void>;
  delete(id: string): Promise<void>;
}
