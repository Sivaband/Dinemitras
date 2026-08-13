/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterTransport } from '../../../domain/printer/transport';
import { PrinterDevice } from '../../../domain/printer/models';
import { PrinterConnectionFailed } from '../../../domain/printer/failures';

export class WebBluetoothTransport implements PrinterTransport {
  private activeDevice: any = null;
  private writeCharacteristic: any = null;

  async connect(device: PrinterDevice): Promise<void> {
    if (!('bluetooth' in navigator)) {
      throw new PrinterConnectionFailed('Web Bluetooth is not supported in this browser.');
    }

    try {
      // Find the device from permitted devices or request it
      let btDevice: any = null;
      if ((navigator as any).bluetooth.getDevices) {
        const pairedDevices = await (navigator as any).bluetooth.getDevices();
        btDevice = pairedDevices.find((d: any) => d.id === device.address || d.name === device.name);
      }

      if (!btDevice) {
        // If not found, request via browser dialogue (requires active user gesture, fallback)
        btDevice = await (navigator as any).bluetooth.requestDevice({
          filters: [{ name: device.name }],
          optionalServices: [
            '000018f0-0000-1000-8000-00805f9b34fb', // Thermal printer service
            '00001101-0000-1000-8000-00805f9b34fb', // SPP UUID
            '49535343-fe7d-4ae5-8fa9-9fafd205e455', // ISSC BT UUID
            '0000e850-0000-1000-8000-00805f9b34fb', // POS Service
          ],
        });
      }

      if (!btDevice) {
        throw new PrinterConnectionFailed('Device pairing request was cancelled by the user.');
      }

      const server = await btDevice.gatt.connect();

      // Look for write characteristics
      let service;
      const serviceUUIDs = [
        '000018f0-0000-1000-8000-00805f9b34fb',
        '49535343-fe7d-4ae5-8fa9-9fafd205e455',
        '00001101-0000-1000-8000-00805f9b34fb',
        '0000e850-0000-1000-8000-00805f9b34fb',
      ];

      for (const uuid of serviceUUIDs) {
        try {
          service = await server.getPrimaryService(uuid);
          if (service) break;
        } catch (e) {
          // Try next UUID
        }
      }

      if (!service) {
        try {
          const services = await server.getPrimaryServices();
          service = services[0];
        } catch (err) {
          throw new PrinterConnectionFailed('Could not find writeable GATT services on this printer.');
        }
      }

      if (!service) {
        throw new PrinterConnectionFailed('GATT printer service not found.');
      }

      const characteristics = await service.getCharacteristics();
      const writeChar = characteristics.find(
        (c: any) => c.properties.write || c.properties.writeWithoutResponse
      );

      if (!writeChar) {
        throw new PrinterConnectionFailed('Printer does not expose a write characteristic.');
      }

      this.activeDevice = btDevice;
      this.writeCharacteristic = writeChar;
    } catch (error: any) {
      this.disconnect();
      throw new PrinterConnectionFailed(error.message || error.toString());
    }
  }

  async disconnect(): Promise<void> {
    if (this.activeDevice && this.activeDevice.gatt && this.activeDevice.gatt.connected) {
      try {
        this.activeDevice.gatt.disconnect();
      } catch (e) {
        console.warn('Error disconnecting Web Bluetooth', e);
      }
    }
    this.activeDevice = null;
    this.writeCharacteristic = null;
  }

  async write(data: Uint8Array): Promise<void> {
    if (!this.writeCharacteristic) {
      throw new PrinterConnectionFailed('Bluetooth printer is not connected.');
    }

    // Write in MTU chunks (max 20 bytes is standard for older BLE stacks)
    const chunkSize = 20;
    for (let i = 0; i < data.length; i += chunkSize) {
      const chunk = data.slice(i, i + chunkSize);
      await this.writeCharacteristic.writeValueWithoutResponse(chunk);
      // Wait slightly between chunks to prevent buffer overflow in printer's chip
      await new Promise((resolve) => setTimeout(resolve, 15));
    }
  }

  isConnected(): boolean {
    return !!(this.activeDevice && this.activeDevice.gatt && this.activeDevice.gatt.connected);
  }
}
