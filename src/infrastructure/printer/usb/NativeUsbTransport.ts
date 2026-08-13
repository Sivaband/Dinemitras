/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterTransport } from '../../../domain/printer/transport';
import { PrinterDevice } from '../../../domain/printer/models';
import { PrinterConnectionFailed } from '../../../domain/printer/failures';

interface CapacitorUsbPlugin {
  connect(options: { vendorId: number; productId: number }): Promise<void>;
  disconnect(): Promise<void>;
  write(options: { data: string }): Promise<void>; // base64 encoded
  isConnected(): Promise<{ connected: boolean }>;
}

export class NativeUsbTransport implements PrinterTransport {
  private isConnectedFlag: boolean = false;
  private connectedDevice: PrinterDevice | null = null;

  private getPlugin(): CapacitorUsbPlugin | null {
    const capacitor = (window as any).Capacitor;
    if (capacitor && capacitor.Plugins && capacitor.Plugins.UsbPrinter) {
      return capacitor.Plugins.UsbPrinter as CapacitorUsbPlugin;
    }
    return null;
  }

  async connect(device: PrinterDevice): Promise<void> {
    const plugin = this.getPlugin();
    if (!plugin) {
      throw new PrinterConnectionFailed('Capacitor native USB plugin is not available on this platform.');
    }

    if (device.vendorId === undefined || device.productId === undefined) {
      throw new PrinterConnectionFailed('Vendor ID and Product ID are required for native USB connection.');
    }

    try {
      await plugin.connect({
        vendorId: device.vendorId,
        productId: device.productId,
      });
      this.connectedDevice = device;
      this.isConnectedFlag = true;
    } catch (e: any) {
      this.isConnectedFlag = false;
      this.connectedDevice = null;
      throw new PrinterConnectionFailed(`Native USB connection failed: ${e.message || e}`);
    }
  }

  async disconnect(): Promise<void> {
    const plugin = this.getPlugin();
    if (plugin) {
      try {
        await plugin.disconnect();
      } catch (e) {
        console.warn('Native USB disconnect error', e);
      }
    }
    this.connectedDevice = null;
    this.isConnectedFlag = false;
  }

  async write(data: Uint8Array): Promise<void> {
    const plugin = this.getPlugin();
    if (!plugin || !this.isConnectedFlag) {
      throw new PrinterConnectionFailed('Native USB printer is not connected.');
    }

    try {
      // Base64 encode raw bytes
      const binaryString = Array.from(data)
        .map((byte) => String.fromCharCode(byte))
        .join('');
      const base64Data = btoa(binaryString);

      await plugin.write({ data: base64Data });
    } catch (e: any) {
      throw new PrinterConnectionFailed(`Native USB write failed: ${e.message || e}`);
    }
  }

  isConnected(): boolean {
    return this.isConnectedFlag;
  }
}
