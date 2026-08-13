/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect, vi } from 'vitest';
import { PrintQueue } from '../PrintQueue';
import { PrintJob, PrintJobStatus, PrinterSettings, PrinterConnectionType, PrinterRole } from '../../../domain/printer/models';
import { IPrintJobRepository, IPrinterLogRepository, IPrinterRepository } from '../../../domain/printer/repositories';
import { PrintDocument } from '../PrintDocument';

describe('PrintQueue Spooler', () => {
  const mockJobRepo = {
    getById: vi.fn(),
    getByDocumentReference: vi.fn(),
    getByIdempotencyKey: vi.fn(),
    getPendingJobs: vi.fn(),
    getAllPendingJobs: vi.fn().mockResolvedValue([]),
    save: vi.fn(),
    getHistory: vi.fn(),
  } as unknown as IPrintJobRepository;

  const mockLogRepo = {
    add: vi.fn().mockImplementation((log) => Promise.resolve({ ...log, id: 'log_1', timestamp: new Date().toISOString() })),
    getByPrinter: vi.fn(),
    getByJob: vi.fn(),
    clear: vi.fn(),
  } as unknown as IPrinterLogRepository;

  const mockPrinterRepo = {
    getById: vi.fn(),
    getByCashierAndTerminal: vi.fn(),
    getActiveByRole: vi.fn(),
    save: vi.fn(),
    delete: vi.fn(),
  } as unknown as IPrinterRepository;

  it('should successfully enqueue new print jobs and check idempotency', async () => {
    const queue = new PrintQueue(mockJobRepo, mockLogRepo, mockPrinterRepo);

    // Mock search for duplicate key
    vi.mocked(mockJobRepo.getByIdempotencyKey).mockResolvedValue(null);

    const doc = new PrintDocument().text('Spool Test');
    const job = await queue.enqueue(
      'printer_id_123',
      'cashier_id_123',
      'RECEIPT',
      'ORDER-001',
      doc.toJSON(),
      300
    );

    expect(job).toBeDefined();
    expect(job.status).toBe(PrintJobStatus.pending);
    expect(job.idempotencyKey).toBe('cashier_id_123_ORDER-001_RECEIPT');
    expect(mockJobRepo.save).toHaveBeenCalled();
  });

  it('should return existing completed job if idempotency key matches', async () => {
    const queue = new PrintQueue(mockJobRepo, mockLogRepo, mockPrinterRepo);
    const existingJob: PrintJob = {
      id: 'job_existing',
      printerId: 'printer_id_123',
      cashierId: 'cashier_id_123',
      documentType: 'RECEIPT',
      documentReference: 'ORDER-001',
      idempotencyKey: 'cashier_id_123_ORDER-001_RECEIPT',
      status: PrintJobStatus.completed,
      attempts: 1,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30000).toISOString(),
      documentData: [],
    };

    vi.mocked(mockJobRepo.getByIdempotencyKey).mockResolvedValue(existingJob);

    const doc = new PrintDocument().text('Spool Test');
    const job = await queue.enqueue(
      'printer_id_123',
      'cashier_id_123',
      'RECEIPT',
      'ORDER-001',
      doc.toJSON()
    );

    expect(job.id).toBe('job_existing');
    expect(job.status).toBe(PrintJobStatus.completed);
  });
});
