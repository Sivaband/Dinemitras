/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterDevice } from './models';

export interface PrinterTransport {
  connect(device: PrinterDevice): Promise<void>;
  disconnect(): Promise<void>;
  write(data: Uint8Array): Promise<void>;
  isConnected(): boolean;
}
