/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterSettings, PrintJob, PrinterLog, PrinterRole } from './models';

export interface IPrinterRepository {
  getById(id: string): Promise<PrinterSettings | null>;
  getByCashierAndTerminal(cashierId: string, terminalId: string): Promise<PrinterSettings[]>;
  getActiveByRole(cashierId: string, terminalId: string, role: PrinterRole): Promise<PrinterSettings | null>;
  save(settings: PrinterSettings): Promise<void>;
  delete(id: string): Promise<void>;
}

export interface IPrintJobRepository {
  getById(id: string): Promise<PrintJob | null>;
  getByDocumentReference(documentReference: string): Promise<PrintJob | null>;
  getByIdempotencyKey(idempotencyKey: string): Promise<PrintJob | null>;
  getPendingJobs(cashierId: string): Promise<PrintJob[]>;
  getAllPendingJobs(): Promise<PrintJob[]>;
  save(job: PrintJob): Promise<void>;
  getHistory(cashierId: string, limit?: number): Promise<PrintJob[]>;
}

export interface IPrinterLogRepository {
  add(log: Omit<PrinterLog, 'id' | 'timestamp'>): Promise<PrinterLog>;
  getByPrinter(printerId: string, limit?: number): Promise<PrinterLog[]>;
  getByJob(jobId: string): Promise<PrinterLog[]>;
  clear(printerId: string): Promise<void>;
}
