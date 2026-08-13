/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PaymentSettings {
  restaurantId: string;
  billsEnabled: boolean;
  cashEnabled: boolean;
  cardEnabled: boolean;
  upiPaymentEnabled: boolean;
  qrPaymentEnabled: boolean;
  dynamicAmountQrEnabled: boolean;
  showUpiId: boolean;
  showRestaurantName: boolean;
  updatedAt: string;
}

export interface UpiAccount {
  id: string;
  restaurantId: string;
  upiId: string;
  businessName: string;
  isDefault: boolean;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}
