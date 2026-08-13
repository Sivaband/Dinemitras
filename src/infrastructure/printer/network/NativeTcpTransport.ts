/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterTransport } from '../../../domain/printer/transport';
import { PrinterDevice } from '../../../domain/printer/models';
import { PrinterConnectionFailed, PrinterWriteFailed } from '../../../domain/printer/failures';

interface CapacitorTcpSocketPlugin {
  connect(options: { address: string; port: number }): Promise<void>;
  disconnect(): Promise<void>;
  write(options: { data: string }): Promise<void>; // base64 payload
  isConnected(): Promise<{ connected: boolean }>;
}

export class NativeTcpTransport implements PrinterTransport {
  private isConnectedFlag: boolean = false;
  private deviceAddress: string | null = null;
  private readonly defaultPort = 9100;

  private getPlugin(): CapacitorTcpSocketPlugin | null {
    const capacitor = (window as any).Capacitor;
    if (capacitor && capacitor.Plugins && capacitor.Plugins.TcpSocket) {
      return capacitor.Plugins.TcpSocket as CapacitorTcpSocketPlugin;
    }
    return null;
  }

  async connect(device: PrinterDevice): Promise<void> {
    const plugin = this.getPlugin();
    if (!plugin) {
      throw new PrinterConnectionFailed('Capacitor native raw TCP socket plugin is not available on this platform.');
    }

    try {
      // Address can contain IP:Port, let's extract
      let host = device.address;
      let port = this.defaultPort;
      if (device.address.includes(':')) {
        const parts = device.address.split(':');
        host = parts[0];
        port = parseInt(parts[1]) || this.defaultPort;
      }

      await plugin.connect({ address: host, port });
      this.deviceAddress = device.address;
      this.isConnectedFlag = true;
    } catch (e: any) {
      this.isConnectedFlag = false;
      this.deviceAddress = null;
      throw new PrinterConnectionFailed(`Raw TCP connection to ${device.address} failed: ${e.message || e}`);
    }
  }

  async disconnect(): Promise<void> {
    const plugin = this.getPlugin();
    if (plugin) {
      try {
        await plugin.disconnect();
      } catch (e) {
        console.warn('Native TCP disconnect failed:', e);
      }
    }
    this.deviceAddress = null;
    this.isConnectedFlag = false;
  }

  async write(data: Uint8Array): Promise<void> {
    const plugin = this.getPlugin();
    if (!plugin || !this.isConnectedFlag) {
      throw new PrinterConnectionFailed('Raw TCP socket is not connected.');
    }

    try {
      const binaryString = Array.from(data)
        .map((byte) => String.fromCharCode(byte))
        .join('');
      const base64Data = btoa(binaryString);

      await plugin.write({ data: base64Data });
    } catch (e: any) {
      throw new PrinterWriteFailed(`TCP socket write failed: ${e.message || e}`);
    }
  }

  isConnected(): boolean {
    return this.isConnectedFlag;
  }
}
