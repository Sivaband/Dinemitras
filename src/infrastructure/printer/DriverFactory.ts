/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterConnectionType } from '../../domain/printer/models';
import { PrinterDriver } from '../../domain/printer/driver';
import { BluetoothPrinterDriver } from './bluetooth/BluetoothPrinterDriver';
import { WebBluetoothTransport } from './bluetooth/WebBluetoothTransport';
import { NativeBluetoothTransport } from './bluetooth/NativeBluetoothTransport';
import { UsbPrinterDriver } from './usb/UsbPrinterDriver';
import { WebUsbTransport } from './usb/WebUsbTransport';
import { NativeUsbTransport } from './usb/NativeUsbTransport';
import { WindowsPrinterTransport } from './windows/WindowsPrinterTransport';
import { NetworkPrinterDriver } from './network/NetworkPrinterDriver';
import { NativeTcpTransport } from './network/NativeTcpTransport';
import { LocalPrintAgentTransport } from './network/LocalPrintAgentTransport';

// A specialized Windows Usb Printer Driver that uses the Windows transport
class WindowsUsbPrinterDriver extends UsbPrinterDriver {
  constructor(windowsTransport: WindowsPrinterTransport) {
    // Pass the capability-based windows transport as the communication channel
    super(windowsTransport as any, windowsTransport as any);
  }
}

export class DriverFactory {
  private static bluetoothDriver: BluetoothPrinterDriver | null = null;
  private static usbDriver: UsbPrinterDriver | null = null;
  private static windowsUsbDriver: UsbPrinterDriver | null = null;
  private static networkDriver: NetworkPrinterDriver | null = null;

  static getDriver(connectionType: PrinterConnectionType): PrinterDriver {
    const userAgent = typeof window !== 'undefined' ? window.navigator.userAgent : '';
    const platform = typeof window !== 'undefined' ? (window.navigator as any).platform || '' : '';
    const isWindows = userAgent.includes('Windows') || platform.indexOf('Win') !== -1;

    switch (connectionType) {
      case PrinterConnectionType.bluetooth:
        if (!this.bluetoothDriver) {
          this.bluetoothDriver = new BluetoothPrinterDriver(
            new WebBluetoothTransport(),
            new NativeBluetoothTransport()
          );
        }
        return this.bluetoothDriver;

      case PrinterConnectionType.usb:
        if (isWindows) {
          if (!this.windowsUsbDriver) {
            this.windowsUsbDriver = new WindowsUsbPrinterDriver(new WindowsPrinterTransport());
          }
          return this.windowsUsbDriver;
        } else {
          if (!this.usbDriver) {
            this.usbDriver = new UsbPrinterDriver(
              new WebUsbTransport(),
              new NativeUsbTransport()
            );
          }
          return this.usbDriver;
        }

      case PrinterConnectionType.network:
        if (!this.networkDriver) {
          this.networkDriver = new NetworkPrinterDriver(
            new NativeTcpTransport(),
            new LocalPrintAgentTransport()
          );
        }
        return this.networkDriver;

      default:
        throw new Error(`Unsupported connection type: ${connectionType}`);
    }
  }
}
