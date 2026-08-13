/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PaymentSettings, UpiAccount } from '../../domain/payment/models';
import { IPaymentSettingsRepository, IUpiAccountRepository } from '../../domain/payment/repositories';
import { InvalidUpiId, PaymentAlreadyCompleted } from '../../domain/payment/failures';
import { UpiQrPaymentProvider } from '../../domain/payment/provider';

export class PaymentManager {
  constructor(
    private readonly settingsRepo: IPaymentSettingsRepository,
    private readonly upiRepo: IUpiAccountRepository
  ) {}

  /**
   * Retrieves active payment settings for a restaurant.
   */
  async getSettings(restaurantId: string): Promise<PaymentSettings> {
    const existing = await this.settingsRepo.get(restaurantId);
    if (existing) return existing;

    // Return default settings matching requirements
    return {
      restaurantId,
      billsEnabled: true,
      cashEnabled: true,
      cardEnabled: true,
      upiPaymentEnabled: true,
      qrPaymentEnabled: true,
      dynamicAmountQrEnabled: true,
      showUpiId: true,
      showRestaurantName: true,
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * Saves active payment settings for a restaurant. Scopes checks to user role and tenant.
   */
  async saveSettings(restaurantId: string, settings: PaymentSettings, userRole: string): Promise<void> {
    if (userRole !== 'restaurant_admin' && userRole !== 'manager') {
      throw new Error('PaymentPermissionDenied: Only managers and admins can change payment settings.');
    }

    if (settings.restaurantId !== restaurantId) {
      throw new Error('TenantIsolationViolation: Cannot save settings for another restaurant.');
    }

    await this.settingsRepo.save(settings);
  }

  /**
   * Lists all UPI accounts configured for this restaurant.
   */
  async getUpiAccounts(restaurantId: string): Promise<UpiAccount[]> {
    return this.upiRepo.getByRestaurant(restaurantId);
  }

  /**
   * Saves a UPI account for this restaurant. Validates UPI format and authorization.
   */
  async saveUpiAccount(restaurantId: string, account: UpiAccount, userRole: string): Promise<void> {
    if (userRole !== 'restaurant_admin' && userRole !== 'manager') {
      throw new Error('PaymentPermissionDenied: Only managers and admins can change UPI settings.');
    }

    if (account.restaurantId !== restaurantId) {
      throw new Error('TenantIsolationViolation: Cannot save UPI accounts for another restaurant.');
    }

    // Validate UPI ID format
    if (!account.upiId.includes('@')) {
      throw new InvalidUpiId('Invalid UPI ID. It must contain the "@" symbol (e.g. merchant@upi).');
    }

    await this.upiRepo.save(account);
  }

  /**
   * Deletes a UPI account.
   */
  async deleteUpiAccount(restaurantId: string, accountId: string, userRole: string): Promise<void> {
    if (userRole !== 'restaurant_admin' && userRole !== 'manager') {
      throw new Error('PaymentPermissionDenied: Only managers and admins can delete UPI accounts.');
    }

    const list = await this.upiRepo.getByRestaurant(restaurantId);
    const exists = list.some((a) => a.id === accountId);
    if (!exists) {
      throw new Error('UpiAccountNotFound: Account not found or unauthorized.');
    }

    await this.upiRepo.delete(accountId);
  }

  /**
   * Generates dynamic UPI payment URL.
   */
  async generateUpiQrUri(restaurantId: string, amount: number, orderId: string): Promise<string> {
    const settings = await this.getSettings(restaurantId);
    if (!settings.upiPaymentEnabled || !settings.qrPaymentEnabled) {
      throw new Error('UpiQrDisabled: UPI QR payments are disabled in administration settings.');
    }

    const accounts = await this.upiRepo.getByRestaurant(restaurantId);
    const activeAccount =
      accounts.find((a) => a.enabled && a.isDefault) ||
      accounts.find((a) => a.enabled) ||
      accounts[0];

    const finalUpiId = activeAccount ? activeAccount.upiId : 'dinemitras@ybl';
    const finalBusinessName = settings.showRestaurantName
      ? activeAccount
        ? activeAccount.businessName
        : 'DineMitras'
      : '';

    const provider = new UpiQrPaymentProvider(finalUpiId, finalBusinessName);
    return provider.createPayment(orderId, amount);
  }

  /**
   * Confirms payment for an order. Prevents duplicate payments.
   */
  async confirmPayment(orderId: string, currentStatus: string, userRole: string): Promise<void> {
    if (userRole !== 'cashier') {
      throw new Error('PrinterPermissionDenied: Only cashier role is authorized to perform checkout validation.');
    }

    if (currentStatus === 'PAID' || currentStatus === 'completed' || currentStatus === 'CLOSED') {
      throw new PaymentAlreadyCompleted('Double Settle Prevention: Order is already paid.');
    }
  }
}
