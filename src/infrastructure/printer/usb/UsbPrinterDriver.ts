/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterDriver } from '../../../domain/printer/driver';
import { PrinterDevice, PrinterHealth, PrinterConnectionType } from '../../../domain/printer/models';
import { PrinterTransport } from '../../../domain/printer/transport';
import { WebUsbTransport } from './WebUsbTransport';
import { NativeUsbTransport } from './NativeUsbTransport';

export class UsbPrinterDriver extends PrinterDriver {
  private activeTransport: PrinterTransport;
  private currentDevice: PrinterDevice | null = null;

  constructor(
    private readonly webTransport: WebUsbTransport,
    private readonly nativeTransport: NativeUsbTransport
  ) {
    super();
    const capacitor = typeof window !== 'undefined' ? (window as any).Capacitor : undefined;
    if (capacitor && capacitor.isNativePlatform()) {
      this.activeTransport = this.nativeTransport;
    } else {
      this.activeTransport = this.webTransport;
    }
  }

  async discover(): Promise<PrinterDevice[]> {
    const capacitor = typeof window !== 'undefined' ? (window as any).Capacitor : undefined;
    if (capacitor && capacitor.isNativePlatform() && capacitor.Plugins.UsbPrinter) {
      try {
        const result = await capacitor.Plugins.UsbPrinter.listDevices();
        return (result.devices || []).map((d: any) => ({
          id: `${d.vendorId}_${d.productId}`,
          name: d.name || `USB Printer (V:${d.vendorId} P:${d.productId})`,
          address: d.serialNumber || `${d.vendorId}_${d.productId}`,
          connectionType: PrinterConnectionType.usb,
          vendorId: d.vendorId,
          productId: d.productId,
          manufacturer: d.manufacturer,
          model: d.model,
          connectionState: PrinterHealth.disconnected,
          lastSeenAt: new Date().toISOString(),
        }));
      } catch (e) {
        console.warn('Native USB discover failed:', e);
        return [];
      }
    }

    if ('usb' in (navigator as any)) {
      try {
        const devices = await (navigator as any).usb.getDevices();
        return devices.map((d: any) => ({
          id: `${d.vendorId}_${d.productId}`,
          name: d.productName || `USB Printer (V:${d.vendorId} P:${d.productId})`,
          address: d.serialNumber || `${d.vendorId}_${d.productId}`,
          connectionType: PrinterConnectionType.usb,
          vendorId: d.vendorId,
          productId: d.productId,
          manufacturer: d.manufacturerName,
          model: d.productName,
          connectionState: d.opened ? PrinterHealth.connected : PrinterHealth.disconnected,
          lastSeenAt: new Date().toISOString(),
        }));
      } catch (e) {
        console.warn('WebUSB getDevices failed:', e);
        return [];
      }
    }

    return [];
  }

  async connect(device: PrinterDevice): Promise<void> {
    const capacitor = typeof window !== 'undefined' ? (window as any).Capacitor : undefined;
    if (capacitor && capacitor.isNativePlatform()) {
      this.activeTransport = this.nativeTransport;
    } else {
      this.activeTransport = this.webTransport;
    }

    await this.activeTransport.connect(device);
    this.currentDevice = device;
  }

  async disconnect(): Promise<void> {
    await this.activeTransport.disconnect();
    this.currentDevice = null;
  }

  async isConnected(): Promise<boolean> {
    return this.activeTransport.isConnected();
  }

  async write(data: Uint8Array): Promise<void> {
    await this.activeTransport.write(data);
  }

  async healthCheck(): Promise<PrinterHealth> {
    const connected = this.activeTransport.isConnected();
    if (!connected) {
      return PrinterHealth.disconnected;
    }
    return PrinterHealth.ready;
  }
}
