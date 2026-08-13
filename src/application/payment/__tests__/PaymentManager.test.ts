/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi } from 'vitest';
import { PaymentManager } from '../PaymentManager';
import { IPaymentSettingsRepository, IUpiAccountRepository } from '../../../domain/payment/repositories';
import { PaymentSettings, UpiAccount } from '../../../domain/payment/models';
import { InvalidUpiId, PaymentAlreadyCompleted } from '../../../domain/payment/failures';

describe('PaymentManager Service', () => {
  const mockSettingsRepo = {
    get: vi.fn(),
    save: vi.fn(),
  } as unknown as IPaymentSettingsRepository;

  const mockUpiRepo = {
    getByRestaurant: vi.fn(),
    save: vi.fn(),
    delete: vi.fn(),
  } as unknown as IUpiAccountRepository;

  it('should load default payment settings if no config in repository', async () => {
    const manager = new PaymentManager(mockSettingsRepo, mockUpiRepo);
    vi.mocked(mockSettingsRepo.get).mockResolvedValue(null);

    const settings = await manager.getSettings('restaurant_abc');
    expect(settings.restaurantId).toBe('restaurant_abc');
    expect(settings.billsEnabled).toBe(true);
    expect(settings.cashEnabled).toBe(true);
    expect(settings.upiPaymentEnabled).toBe(true);
  });

  it('should restrict saving settings to admin and manager roles', async () => {
    const manager = new PaymentManager(mockSettingsRepo, mockUpiRepo);
    const settings: PaymentSettings = {
      restaurantId: 'restaurant_abc',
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

    // Should throw error for WAITER
    await expect(manager.saveSettings('restaurant_abc', settings, 'waiter')).rejects.toThrow(
      'PaymentPermissionDenied'
    );

    // Should succeed for MANAGER
    vi.mocked(mockSettingsRepo.save).mockResolvedValue(undefined);
    await expect(manager.saveSettings('restaurant_abc', settings, 'manager')).resolves.not.toThrow();
    expect(mockSettingsRepo.save).toHaveBeenCalledWith(settings);
  });

  it('should validate UPI ID contains the "@" character', async () => {
    const manager = new PaymentManager(mockSettingsRepo, mockUpiRepo);
    const badAccount: UpiAccount = {
      id: 'upi_1',
      restaurantId: 'restaurant_abc',
      upiId: 'bad_address_no_at',
      businessName: 'My Restaurant',
      isDefault: true,
      enabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await expect(manager.saveUpiAccount('restaurant_abc', badAccount, 'manager')).rejects.toThrow(
      InvalidUpiId
    );

    const goodAccount: UpiAccount = {
      ...badAccount,
      upiId: 'good@okaxis',
    };

    vi.mocked(mockUpiRepo.save).mockResolvedValue(undefined);
    await expect(manager.saveUpiAccount('restaurant_abc', goodAccount, 'manager')).resolves.not.toThrow();
    expect(mockUpiRepo.save).toHaveBeenCalledWith(goodAccount);
  });

  it('should prevent cashier from confirming payment if order is already PAID', async () => {
    const manager = new PaymentManager(mockSettingsRepo, mockUpiRepo);

    // Non-cashier roles are unauthorized
    await expect(manager.confirmPayment('order_1', 'PENDING', 'waiter')).rejects.toThrow(
      'PrinterPermissionDenied'
    );

    // Cashier cannot confirm already PAID order (lockout)
    await expect(manager.confirmPayment('order_1', 'PAID', 'cashier')).rejects.toThrow(
      PaymentAlreadyCompleted
    );

    // Cashier can confirm pending order
    await expect(manager.confirmPayment('order_1', 'PENDING', 'cashier')).resolves.not.toThrow();
  });
});
