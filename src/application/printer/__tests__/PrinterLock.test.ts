/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { PrinterLock } from '../PrinterLock';

describe('PrinterLock', () => {
  it('should serialize locks per printer and execute sequentially', async () => {
    const printerId = 'printer_test_lock_1';
    const trace: string[] = [];

    const release1 = await PrinterLock.acquire(printerId);
    trace.push('lock_1_acquired');

    const promise2 = PrinterLock.acquire(printerId).then((release2) => {
      trace.push('lock_2_acquired');
      release2();
    });

    // Verify lock 2 is waiting and hasn't executed
    expect(trace).toEqual(['lock_1_acquired']);

    // Release lock 1, allowing lock 2 to proceed
    release1();
    await promise2;

    expect(trace).toEqual(['lock_1_acquired', 'lock_2_acquired']);
  });

  it('should allow concurrent locking on different printers', async () => {
    const printerA = 'printer_a';
    const printerB = 'printer_b';
    const trace: string[] = [];

    const releaseA = await PrinterLock.acquire(printerA);
    trace.push('a_acquired');

    const releaseB = await PrinterLock.acquire(printerB);
    trace.push('b_acquired');

    expect(trace).toEqual(['a_acquired', 'b_acquired']);

    releaseA();
    releaseB();
  });
});
