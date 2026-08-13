/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterTransport } from '../../../domain/printer/transport';
import { PrinterDevice } from '../../../domain/printer/models';
import { PrinterConnectionFailed, PrinterWriteFailed } from '../../../domain/printer/failures';
import { WebUsbTransport } from '../usb/WebUsbTransport';
import { NativeUsbTransport } from '../usb/NativeUsbTransport';

export class WindowsPrinterTransport implements PrinterTransport {
  private selectedMode: 'webusb' | 'nativeusb' | 'spooler' | 'agent' | null = null;
  private webUsb = new WebUsbTransport();
  private nativeUsb = new NativeUsbTransport();
  private printerDevice: PrinterDevice | null = null;

  async connect(device: PrinterDevice): Promise<void> {
    this.printerDevice = device;
    const capacitor = (window as any).Capacitor;

    // 1. Try Native USB if on a native platform wrapper
    if (capacitor && capacitor.isNativePlatform() && capacitor.Plugins.UsbPrinter) {
      try {
        await this.nativeUsb.connect(device);
        this.selectedMode = 'nativeusb';
        return;
      } catch (e) {
        console.warn('Windows native USB connection attempt failed, trying other channels...', e);
      }
    }

    // 2. Try WebUSB if running in a WebUSB compatible browser
    if ('usb' in navigator) {
      try {
        await this.webUsb.connect(device);
        this.selectedMode = 'webusb';
        return;
      } catch (e) {
        console.warn('Windows WebUSB connection attempt failed, trying print agent/spooler...', e);
      }
    }

    // 3. Try Native Windows Spooler plugin
    if (capacitor && capacitor.Plugins && capacitor.Plugins.WindowsSpooler) {
      try {
        const result = await capacitor.Plugins.WindowsSpooler.checkStatus({ printerName: device.name });
        if (result.ready) {
          this.selectedMode = 'spooler';
          return;
        }
      } catch (e) {
        console.warn('Windows native Spooler check failed:', e);
      }
    }

    // 4. Try Local Print Agent REST API on localhost:9100
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 800);
      const res = await fetch('http://localhost:9100/status', {
        method: 'GET',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (res.ok) {
        this.selectedMode = 'agent';
        return;
      }
    } catch (e) {
      console.warn('Windows Local Print Agent check failed on localhost:9100');
    }

    throw new PrinterConnectionFailed(
      'No compatible Windows communication transport is available (WebUSB, Native USB, Spooler, and Local Agent all failed).'
    );
  }

  async disconnect(): Promise<void> {
    if (this.selectedMode === 'webusb') {
      await this.webUsb.disconnect();
    } else if (this.selectedMode === 'nativeusb') {
      await this.nativeUsb.disconnect();
    }
    this.selectedMode = null;
    this.printerDevice = null;
  }

  async write(data: Uint8Array): Promise<void> {
    if (!this.selectedMode) {
      throw new PrinterConnectionFailed('Windows printer transport is not connected.');
    }

    if (this.selectedMode === 'webusb') {
      await this.webUsb.write(data);
    } else if (this.selectedMode === 'nativeusb') {
      await this.nativeUsb.write(data);
    } else if (this.selectedMode === 'spooler') {
      try {
        const capacitor = (window as any).Capacitor;
        const plugin = capacitor.Plugins.WindowsSpooler;
        const binaryString = Array.from(data)
          .map((byte) => String.fromCharCode(byte))
          .join('');
        const base64Data = btoa(binaryString);

        await plugin.printRaw({
          printerName: this.printerDevice?.name,
          data: base64Data,
        });
      } catch (err: any) {
        throw new PrinterWriteFailed(`Windows Spooler raw print failed: ${err.message || err}`);
      }
    } else if (this.selectedMode === 'agent') {
      try {
        const binaryString = Array.from(data)
          .map((byte) => String.fromCharCode(byte))
          .join('');
        const base64Data = btoa(binaryString);

        const response = await fetch('http://localhost:9100/print', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            printerName: this.printerDevice?.name,
            data: base64Data,
          }),
        });

        if (!response.ok) {
          throw new Error(`Print Agent returned status ${response.status}`);
        }
      } catch (err: any) {
        throw new PrinterWriteFailed(`Local Print Agent post failed: ${err.message || err}`);
      }
    }
  }

  isConnected(): boolean {
    if (this.selectedMode === 'webusb') return this.webUsb.isConnected();
    if (this.selectedMode === 'nativeusb') return this.nativeUsb.isConnected();
    return this.selectedMode !== null;
  }
}
