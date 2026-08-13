/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PaymentProvider {
  createPayment(orderId: string, amount: number): Promise<string>;
  getPaymentStatus(paymentId: string): Promise<'PENDING' | 'PAID' | 'FAILED'>;
  verifyPayment(paymentId: string): Promise<boolean>;
  cancelPayment(paymentId: string): Promise<void>;
}

export class UpiQrPaymentProvider implements PaymentProvider {
  constructor(
    private readonly upiId: string,
    private readonly businessName: string
  ) {}

  async createPayment(orderId: string, amount: number): Promise<string> {
    const cleanBusinessName = encodeURIComponent(this.businessName);
    return `upi://pay?pa=${this.upiId}&pn=${cleanBusinessName}&am=${amount.toFixed(2)}&cu=INR`;
  }

  async getPaymentStatus(paymentId: string): Promise<'PENDING' | 'PAID' | 'FAILED'> {
    // Standard UPI QR flows require manual confirmation
    return 'PENDING';
  }

  async verifyPayment(paymentId: string): Promise<boolean> {
    return true;
  }

  async cancelPayment(paymentId: string): Promise<void> {}
}
