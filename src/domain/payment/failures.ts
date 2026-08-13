/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export class PaymentConfigurationInvalid extends Error {
  constructor(message = 'Payment settings configuration is invalid.') {
    super(message);
    this.name = 'PaymentConfigurationInvalid';
  }
}

export class PaymentAlreadyCompleted extends Error {
  constructor(message = 'This payment has already been completed.') {
    super(message);
    this.name = 'PaymentAlreadyCompleted';
  }
}

export class InvalidUpiId extends Error {
  constructor(message = 'The provided UPI ID is invalid. It must contain the "@" symbol.') {
    super(message);
    this.name = 'InvalidUpiId';
  }
}

export class PaymentProviderUnavailable extends Error {
  constructor(message = 'Payment provider is currently offline or unreachable.') {
    super(message);
    this.name = 'PaymentProviderUnavailable';
  }
}
