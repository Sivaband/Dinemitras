/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterTransport } from '../../../domain/printer/transport';
import { PrinterDevice } from '../../../domain/printer/models';
import { PrinterConnectionFailed } from '../../../domain/printer/failures';

// Interface representing the expected native Capacitor Bluetooth Serial Plugin API
interface CapacitorBluetoothSerialPlugin {
  connect(options: { address: string }): Promise<void>;
  disconnect(): Promise<void>;
  write(options: { data: string }): Promise<void>; // Expects Base64 encoded byte data or hex
  isConnected(): Promise<{ connected: boolean }>;
}

export class NativeBluetoothTransport implements PrinterTransport {
  private deviceAddress: string | null = null;
  private isConnectedFlag: boolean = false;

  private getPlugin(): CapacitorBluetoothSerialPlugin | null {
    const capacitor = (window as any).Capacitor;
    if (capacitor && capacitor.Plugins && capacitor.Plugins.BluetoothSerial) {
      return capacitor.Plugins.BluetoothSerial as CapacitorBluetoothSerialPlugin;
    }
    return null;
  }

  async connect(device: PrinterDevice): Promise<void> {
    const plugin = this.getPlugin();
    if (!plugin) {
      throw new PrinterConnectionFailed('Capacitor native Bluetooth Serial plugin is not available on this platform.');
    }

    try {
      await plugin.connect({ address: device.address });
      this.deviceAddress = device.address;
      this.isConnectedFlag = true;
    } catch (error: any) {
      this.isConnectedFlag = false;
      this.deviceAddress = null;
      throw new PrinterConnectionFailed(`Native connection failed: ${error.message || error}`);
    }
  }

  async disconnect(): Promise<void> {
    const plugin = this.getPlugin();
    if (plugin) {
      try {
        await plugin.disconnect();
      } catch (e) {
        console.warn('Native Bluetooth disconnect error', e);
      }
    }
    this.deviceAddress = null;
    this.isConnectedFlag = false;
  }

  async write(data: Uint8Array): Promise<void> {
    const plugin = this.getPlugin();
    if (!plugin || !this.isConnectedFlag) {
      throw new PrinterConnectionFailed('Native Bluetooth printer is not connected.');
    }

    try {
      // Convert Uint8Array to Base64 to safely transmit bytes to native bridge
      const binaryString = Array.from(data)
        .map((byte) => String.fromCharCode(byte))
        .join('');
      const base64Data = btoa(binaryString);

      await plugin.write({ data: base64Data });
    } catch (error: any) {
      throw new PrinterConnectionFailed(`Native Bluetooth write failed: ${error.message || error}`);
    }
  }

  isConnected(): boolean {
    // If native plugin is present, we check our cached status flag.
    // In a fully reactive setup, the plugin handles connection state listeners.
    return this.isConnectedFlag;
  }
}
