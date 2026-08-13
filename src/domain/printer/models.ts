/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum PrinterConnectionType {
  bluetooth = 'bluetooth',
  usb = 'usb',
  network = 'network',
}

export enum PrinterRole {
  receipt = 'receipt',
  kitchen = 'kitchen',
  bar = 'bar',
  label = 'label',
}

export enum PrinterHealth {
  connected = 'connected',
  disconnected = 'disconnected',
  connecting = 'connecting',
  error = 'error',
  paperUnknown = 'paperUnknown',
  ready = 'ready',
  busy = 'busy',
}

export interface PrinterDevice {
  id: string;
  name: string;
  address: string;
  connectionType: PrinterConnectionType;
  manufacturer?: string;
  model?: string;
  vendorId?: number;
  productId?: number;
  serviceUuid?: string;
  signalStrength?: number;
  connectionState: PrinterHealth;
  capabilities?: string[];
  lastSeenAt: string;
}

export interface PrinterSettings {
  id: string;
  cashierId: string;
  terminalId: string;
  printerName: string;
  printerAddress: string;
  connectionType: PrinterConnectionType;
  printerRole: PrinterRole;
  paperWidth: '58mm' | '80mm';
  isDefault: boolean;
  autoRetry: boolean;
  retryAttempts: number;
  retryDelay: number; // in seconds
  enabled: boolean;
  lastConnectedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export enum PrintJobStatus {
  pending = 'pending',
  processing = 'processing',
  completed = 'completed',
  failed = 'failed',
  expired = 'expired',
  cancelled = 'cancelled',
}

export interface PrintJob {
  id: string;
  printerId: string;
  cashierId: string;
  documentType: string;
  documentReference: string;
  idempotencyKey: string;
  status: PrintJobStatus;
  attempts: number;
  createdAt: string;
  completedAt?: string;
  errorMessage?: string;
  expiresAt: string;
  documentData: any; // Raw ESC/POS print document object
}

export enum PrinterLogEvent {
  DISCOVERY_STARTED = 'DISCOVERY_STARTED',
  DISCOVERY_COMPLETED = 'DISCOVERY_COMPLETED',
  DEVICE_FOUND = 'DEVICE_FOUND',
  CONNECT_STARTED = 'CONNECT_STARTED',
  CONNECTED = 'CONNECTED',
  CONNECT_FAILED = 'CONNECT_FAILED',
  DISCONNECTED = 'DISCONNECTED',
  PRINT_QUEUED = 'PRINT_QUEUED',
  PRINT_STARTED = 'PRINT_STARTED',
  PRINT_SUCCESS = 'PRINT_SUCCESS',
  PRINT_FAILED = 'PRINT_FAILED',
  RETRY_STARTED = 'RETRY_STARTED',
  RETRY_FAILED = 'RETRY_FAILED',
  RECONNECT_STARTED = 'RECONNECT_STARTED',
}

export interface PrinterLog {
  id: string;
  printerId: string;
  jobId?: string;
  event: PrinterLogEvent;
  status: 'info' | 'success' | 'warning' | 'error';
  message: string;
  errorCode?: string;
  attempt?: number;
  timestamp: string;
}
