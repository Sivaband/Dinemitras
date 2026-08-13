/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { PrinterCapabilityProbe } from '../PrinterCapabilityProbe';
import { PrinterDevice, PrinterConnectionType, PrinterHealth } from '../../../domain/printer/models';
import { ProbeResult } from '../../../domain/printer/capabilities';

describe('PrinterCapabilityProbe', () => {
  it('should identify compatible printer devices by name signatures', async () => {
    const device: PrinterDevice = {
      id: 'dev_1',
      name: 'Xprinter XP-Q200 Receipt Printer',
      address: '00:11:22:33:44:55',
      connectionType: PrinterConnectionType.bluetooth,
      connectionState: PrinterHealth.disconnected,
      lastSeenAt: new Date().toISOString(),
    };

    const result = await PrinterCapabilityProbe.probe(device);
    expect(result).toBe(ProbeResult.SUPPORTED);
  });

  it('should blacklist and reject audio or wearable devices', async () => {
    const device: PrinterDevice = {
      id: 'dev_2',
      name: 'Airdopes 161 Buds TWS',
      address: '00:11:22:33:44:66',
      connectionType: PrinterConnectionType.bluetooth,
      connectionState: PrinterHealth.disconnected,
      lastSeenAt: new Date().toISOString(),
    };

    const result = await PrinterCapabilityProbe.probe(device);
    expect(result).toBe(ProbeResult.UNSUPPORTED);
  });

  it('should mark generic unknown names as UNKNOWN', async () => {
    const device: PrinterDevice = {
      id: 'dev_3',
      name: 'COM3 Interface device',
      address: 'COM3',
      connectionType: PrinterConnectionType.usb,
      connectionState: PrinterHealth.disconnected,
      lastSeenAt: new Date().toISOString(),
    };

    const result = await PrinterCapabilityProbe.probe(device);
    expect(result).toBe(ProbeResult.UNKNOWN);
  });
});
