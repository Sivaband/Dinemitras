/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface RetryPolicy {
  autoRetry: boolean;
  retryAttempts: number;
  retryDelay: number; // in seconds
}

export class RetryPolicyHelper {
  /**
   * Calculates delay in milliseconds.
   */
  static getDelayMs(policy: RetryPolicy): number {
    return policy.retryDelay * 1000;
  }
}
