/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum ProbeResult {
  SUPPORTED = 'SUPPORTED',
  UNKNOWN = 'UNKNOWN',
  UNSUPPORTED = 'UNSUPPORTED',
}

export interface PrinterCapabilities {
  manufacturer?: string;
  model?: string;
  supportsEscPos: boolean;
  paperWidths: ('58mm' | '80mm')[];
  hasCutter: boolean;
  probeResult: ProbeResult;
  diagnosticsMessage?: string;
}
