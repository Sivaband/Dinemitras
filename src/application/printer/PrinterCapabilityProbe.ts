/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterDevice, PrinterConnectionType } from '../../domain/printer/models';
import { PrinterDriver } from '../../domain/printer/driver';
import { ProbeResult } from '../../domain/printer/capabilities';

export class PrinterCapabilityProbe {
  private static readonly BLACKLIST_KEYWORDS = [
    'buds', 'airdopes', 'tws', 'headphone', 'headset', 'earphone', 'speaker',
    'watch', 'band', 'wearable', 'tv', 'phone', 'tablet', 'macbook', 'keyboard', 'mouse'
  ];

  private static readonly PRINTER_KEYWORDS = [
    'printer', 'thermal', 'xp-', 'xprinter', 'pos-', 'mpt-', 'receipt',
    'label', 'epson', 'bixolon', 'star', 'citizen', '58mm', '80mm', 'spp-'
  ];

  /**
   * Probes the given device to check if it's a compatible thermal printer.
   */
  static async probe(device: PrinterDevice, driver?: PrinterDriver): Promise<ProbeResult> {
    const nameLower = device.name.toLowerCase();

    // 1. Signature analysis: Check blacklist keywords
    const isBlacklisted = this.BLACKLIST_KEYWORDS.some((kw) => nameLower.includes(kw));
    if (isBlacklisted) {
      return ProbeResult.UNSUPPORTED;
    }

    // 2. Signature analysis: Check printer keywords
    const hasPrinterKeywords = this.PRINTER_KEYWORDS.some((kw) => nameLower.includes(kw));
    if (hasPrinterKeywords) {
      return ProbeResult.SUPPORTED;
    }

    // 3. Transport analysis
    if (device.connectionType === PrinterConnectionType.usb) {
      // Class 7 is the official USB Printer class
      if (device.capabilities?.includes('printer') || nameLower.includes('printer')) {
        return ProbeResult.SUPPORTED;
      }
      return ProbeResult.UNKNOWN;
    }

    if (device.connectionType === PrinterConnectionType.bluetooth) {
      // Common printer service UUIDs
      const commonPrinterUUIDs = [
        '000018f0-0000-1000-8000-00805f9b34fb',
        '00001101-0000-1000-8000-00805f9b34fb', // SPP UUID
        '49535343-fe7d-4ae5-8fa9-9fafd205e455',
        '0000e850-0000-1000-8000-00805f9b34fb'
      ];

      if (device.serviceUuid && commonPrinterUUIDs.includes(device.serviceUuid.toLowerCase())) {
        return ProbeResult.SUPPORTED;
      }
    }

    // 4. Hardware probe via ESC/POS command (if driver is provided and connection can be made)
    if (driver) {
      try {
        const isConnected = await driver.isConnected();
        if (!isConnected) {
          await driver.connect(device);
        }

        // Send DLE EOT status query (DLE EOT 1: Transmit printer status)
        // DLE EOT = 0x10 0x04 0x01
        const statusQuery = new Uint8Array([0x10, 0x04, 0x01]);
        await driver.write(statusQuery);

        // Sleep briefly to let status byte return (if printer supports readback)
        await new Promise((resolve) => setTimeout(resolve, 300));
        
        // Note: Because many cheap thermal printers don't implement the readback channel,
        // or the transport is one-way write-only, we treat a successful connection + write
        // as UNKNOWN instead of UNSUPPORTED.
        return ProbeResult.UNKNOWN;
      } catch (e) {
        console.warn('Hardware probe failed for', device.name, e);
        // Connection error or write error might mean it is not a printer or unavailable
        return ProbeResult.UNSUPPORTED;
      }
    }

    return ProbeResult.UNKNOWN;
  }
}
