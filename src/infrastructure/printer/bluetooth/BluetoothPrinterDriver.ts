/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterDriver } from '../../../domain/printer/driver';
import { PrinterDevice, PrinterHealth, PrinterConnectionType } from '../../../domain/printer/models';
import { PrinterTransport } from '../../../domain/printer/transport';
import { WebBluetoothTransport } from './WebBluetoothTransport';
import { NativeBluetoothTransport } from './NativeBluetoothTransport';

export class BluetoothPrinterDriver extends PrinterDriver {
  private activeTransport: PrinterTransport;
  private currentDevice: PrinterDevice | null = null;

  constructor(
    private readonly webTransport: WebBluetoothTransport,
    private readonly nativeTransport: NativeBluetoothTransport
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
    if (capacitor && capacitor.isNativePlatform() && capacitor.Plugins.BluetoothSerial) {
      try {
        // Retrieve bonded/paired Bluetooth Classic devices
        const result = await capacitor.Plugins.BluetoothSerial.listDevices();
        return (result.devices || []).map((d: any) => ({
          id: d.address,
          name: d.name || 'Bluetooth Device',
          address: d.address,
          connectionType: PrinterConnectionType.bluetooth,
          connectionState: PrinterHealth.disconnected,
          lastSeenAt: new Date().toISOString(),
        }));
      } catch (e) {
        console.warn('Native Bluetooth listDevices failed:', e);
        return [];
      }
    }

    if ('bluetooth' in navigator) {
      try {
        // Query browser permitted bluetooth devices
        const devices = await (navigator as any).bluetooth.getDevices();
        return devices.map((d: any) => ({
          id: d.id,
          name: d.name || 'Bluetooth Device',
          address: d.id,
          connectionType: PrinterConnectionType.bluetooth,
          connectionState: d.gatt?.connected ? PrinterHealth.connected : PrinterHealth.disconnected,
          lastSeenAt: new Date().toISOString(),
        }));
      } catch (e) {
        console.warn('Web Bluetooth getDevices failed:', e);
        return [];
      }
    }

    return [];
  }

  async connect(device: PrinterDevice): Promise<void> {
    // Select the correct transport based on the device or native support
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

    // Optional query check or ready status
    return PrinterHealth.ready;
  }
}
