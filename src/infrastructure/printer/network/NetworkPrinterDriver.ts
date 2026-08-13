/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterDriver } from '../../../domain/printer/driver';
import { PrinterDevice, PrinterHealth, PrinterConnectionType } from '../../../domain/printer/models';
import { PrinterTransport } from '../../../domain/printer/transport';
import { NativeTcpTransport } from './NativeTcpTransport';
import { LocalPrintAgentTransport } from './LocalPrintAgentTransport';

export class NetworkPrinterDriver extends PrinterDriver {
  private activeTransport: PrinterTransport;
  private currentDevice: PrinterDevice | null = null;

  constructor(
    private readonly tcpTransport: NativeTcpTransport,
    private readonly agentTransport: LocalPrintAgentTransport
  ) {
    super();
    const capacitor = typeof window !== 'undefined' ? (window as any).Capacitor : undefined;
    if (capacitor && capacitor.isNativePlatform() && capacitor.Plugins.TcpSocket) {
      this.activeTransport = this.tcpTransport;
    } else {
      this.activeTransport = this.agentTransport;
    }
  }

  async discover(): Promise<PrinterDevice[]> {
    // Network printers are typically manually configured via IP address.
    // However, we check if there are known predefined printers or just return an empty list
    // indicating the user should add a manual IP network address.
    return [];
  }

  async connect(device: PrinterDevice): Promise<void> {
    const capacitor = typeof window !== 'undefined' ? (window as any).Capacitor : undefined;
    if (capacitor && capacitor.isNativePlatform() && capacitor.Plugins.TcpSocket) {
      this.activeTransport = this.tcpTransport;
    } else {
      this.activeTransport = this.agentTransport;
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
