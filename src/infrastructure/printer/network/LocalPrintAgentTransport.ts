/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterTransport } from '../../../domain/printer/transport';
import { PrinterDevice } from '../../../domain/printer/models';
import { PrinterConnectionFailed, PrinterWriteFailed } from '../../../domain/printer/failures';

export class LocalPrintAgentTransport implements PrinterTransport {
  private deviceAddress: string | null = null;
  private isConnectedFlag: boolean = false;

  async connect(device: PrinterDevice): Promise<void> {
    try {
      let host = device.address;
      // Default local print agent endpoint fallback if empty
      if (!host) {
        host = 'localhost:9100';
      }
      const url = host.startsWith('http') ? host : `http://${host}`;

      // Ping check
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1000);
      const res = await fetch(`${url}/status`, {
        method: 'GET',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error(`Print Agent returned status ${res.status}`);
      }

      this.deviceAddress = url;
      this.isConnectedFlag = true;
    } catch (e: any) {
      this.isConnectedFlag = false;
      this.deviceAddress = null;
      throw new PrinterConnectionFailed(`Local Print Agent check failed for ${device.address}: ${e.message || e}`);
    }
  }

  async disconnect(): Promise<void> {
    this.deviceAddress = null;
    this.isConnectedFlag = false;
  }

  async write(data: Uint8Array): Promise<void> {
    if (!this.isConnectedFlag || !this.deviceAddress) {
      throw new PrinterConnectionFailed('Print Agent is not connected.');
    }

    try {
      const binaryString = Array.from(data)
        .map((byte) => String.fromCharCode(byte))
        .join('');
      const base64Data = btoa(binaryString);

      const response = await fetch(`${this.deviceAddress}/print`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          data: base64Data,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP Error ${response.status}`);
      }
    } catch (e: any) {
      throw new PrinterWriteFailed(`Local Print Agent transmission failed: ${e.message || e}`);
    }
  }

  isConnected(): boolean {
    return this.isConnectedFlag;
  }
}
