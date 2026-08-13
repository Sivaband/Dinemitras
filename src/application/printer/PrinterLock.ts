/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export class PrinterLock {
  private static locks: Map<string, Promise<void>> = new Map();

  /**
   * Acquire a lock for a specific printer.
   * Returns a release function that must be called when the print operation completes or fails.
   */
  static async acquire(printerId: string): Promise<() => void> {
    const existing = this.locks.get(printerId) || Promise.resolve();
    let resolveLock: () => void;
    
    const nextPromise = new Promise<void>((resolve) => {
      resolveLock = resolve;
    });

    // Queue the next promise chain for this printer
    this.locks.set(printerId, existing.then(() => nextPromise));

    // Wait for the current active prints to complete
    await existing;

    return () => {
      resolveLock();
      // Remove printer lock from mapping if it hasn't changed to prevent memory leaks
      if (this.locks.get(printerId) === nextPromise) {
        this.locks.delete(printerId);
      }
    };
  }
}
