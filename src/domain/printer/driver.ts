/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterDevice, PrinterHealth } from './models';

export abstract class PrinterDriver {
  abstract discover(): Promise<PrinterDevice[]>;
  abstract connect(device: PrinterDevice): Promise<void>;
  abstract disconnect(): Promise<void>;
  abstract isConnected(): Promise<boolean>;
  abstract write(data: Uint8Array): Promise<void>;
  abstract healthCheck(): Promise<PrinterHealth>;
}
