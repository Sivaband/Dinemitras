/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterTransport } from '../../../domain/printer/transport';
import { PrinterDevice } from '../../../domain/printer/models';
import { PrinterConnectionFailed } from '../../../domain/printer/failures';

export class WebUsbTransport implements PrinterTransport {
  private activeDevice: any = null;
  private endpointOut: number = 1;
  private interfaceNumber: number = 0;

  async connect(device: PrinterDevice): Promise<void> {
    if (!('usb' in (navigator as any))) {
      throw new PrinterConnectionFailed('WebUSB is not supported in this browser.');
    }

    try {
      const usbDevices = await (navigator as any).usb.getDevices();
      let usbDevice = usbDevices.find(
        (d: any) =>
          d.vendorId === device.vendorId &&
          d.productId === device.productId &&
          d.serialNumber === device.address
      );

      if (!usbDevice) {
        // Fallback: search by vendor/product ID
        usbDevice = usbDevices.find(
          (d: any) => d.vendorId === device.vendorId && d.productId === device.productId
        );
      }

      if (!usbDevice) {
        // Request access via browser dialogue if not already permitted
        usbDevice = await (navigator as any).usb.requestDevice({ filters: [] });
      }

      if (!usbDevice) {
        throw new PrinterConnectionFailed('USB printer authorization cancelled.');
      }

      await usbDevice.open();
      await usbDevice.selectConfiguration(1);

      // Find bulk OUT endpoint and class 7 printer interface
      let foundInterface = -1;
      let foundEndpoint = -1;

      for (const config of usbDevice.configurations) {
        for (const iface of config.interfaces) {
          for (const alternate of iface.alternates) {
            if (alternate.interfaceClass === 7) {
              foundInterface = iface.interfaceNumber;
              const endpoint = alternate.endpoints.find(
                (ep: any) => ep.direction === 'out' && ep.type === 'bulk'
              );
              if (endpoint) {
                foundEndpoint = endpoint.endpointNumber;
                break;
              }
            }
          }
          if (foundInterface !== -1) break;
        }
        if (foundInterface !== -1) break;
      }

      // Safe fallbacks for interfaces and endpoints
      if (foundInterface === -1) {
        foundInterface = 0;
        foundEndpoint = 1;
      }

      try {
        await usbDevice.claimInterface(foundInterface);
      } catch (e) {
        // Re-claim interface in case of previous locks
        try {
          await usbDevice.releaseInterface(foundInterface);
          await usbDevice.claimInterface(foundInterface);
        } catch (err: any) {
          throw new PrinterConnectionFailed(`Failed to claim USB interface: ${err.message || err}`);
        }
      }

      this.activeDevice = usbDevice;
      this.interfaceNumber = foundInterface;
      this.endpointOut = foundEndpoint;
    } catch (error: any) {
      this.disconnect();
      throw new PrinterConnectionFailed(error.message || error.toString());
    }
  }

  async disconnect(): Promise<void> {
    if (this.activeDevice) {
      try {
        await this.activeDevice.releaseInterface(this.interfaceNumber);
        await this.activeDevice.close();
      } catch (e) {
        console.warn('Error disconnecting Web USB device', e);
      }
    }
    this.activeDevice = null;
    this.endpointOut = 1;
    this.interfaceNumber = 0;
  }

  async write(data: Uint8Array): Promise<void> {
    if (!this.activeDevice) {
      throw new PrinterConnectionFailed('USB Printer is not connected.');
    }

    try {
      await this.activeDevice.transferOut(this.endpointOut, data);
    } catch (e: any) {
      throw new PrinterConnectionFailed(`USB write failed: ${e.message || e}`);
    }
  }

  isConnected(): boolean {
    return !!(this.activeDevice && this.activeDevice.opened);
  }
}
