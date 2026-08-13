/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrintJob, PrintJobStatus, PrinterLogEvent, PrinterSettings, PrinterRole, PrinterHealth } from '../../domain/printer/models';
import { IPrintJobRepository, IPrinterLogRepository, IPrinterRepository } from '../../domain/printer/repositories';
import { PrinterLock } from './PrinterLock';
import { EscPosRenderer } from './EscPosRenderer';
import { DriverFactory } from '../../infrastructure/printer/DriverFactory';
import { PrintDocument } from './PrintDocument';

export class PrintQueue {
  private static isProcessing = false;

  constructor(
    private readonly jobRepo: IPrintJobRepository,
    private readonly logRepo: IPrinterLogRepository,
    private readonly printerRepo: IPrinterRepository
  ) {}

  /**
   * Enqueues a structured document for background printing.
   */
  async enqueue(
    printerId: string,
    cashierId: string,
    documentType: string,
    documentReference: string,
    documentData: any,
    expiresInSeconds: number = 3600
  ): Promise<PrintJob> {
    // 1. Enforce cashier role check at enqueue time
    if (typeof localStorage !== 'undefined') {
      const activeUserSaved = localStorage.getItem('qr_current_user');
      if (activeUserSaved) {
        const parsed = JSON.parse(activeUserSaved);
        if (parsed.role !== 'cashier') {
          throw new Error('PrinterPermissionDenied: Only cashier role is authorized to perform printer queue operations.');
        }
      }
    }

    const idempotencyKey = `${cashierId}_${documentReference}_${documentType}`;

    // 2. Validate Idempotency: Check if print job already exists
    const existing = await this.jobRepo.getByIdempotencyKey(idempotencyKey);
    if (existing) {
      if (existing.status === PrintJobStatus.completed) {
        return existing;
      }
      if (existing.status === PrintJobStatus.processing || existing.status === PrintJobStatus.pending) {
        return existing;
      }
    }

    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000).toISOString();
    const job: PrintJob = {
      id: `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      printerId,
      cashierId,
      documentType,
      documentReference,
      idempotencyKey,
      status: PrintJobStatus.pending,
      attempts: 0,
      createdAt: new Date().toISOString(),
      expiresAt,
      documentData,
    };

    await this.jobRepo.save(job);

    await this.logRepo.add({
      printerId,
      jobId: job.id,
      event: PrinterLogEvent.PRINT_QUEUED,
      status: 'info',
      message: `Print job queued for printer ${printerId}: Ref ${documentReference}`,
    });

    // Start background processing loop asynchronously
    this.processQueue().then();

    return job;
  }

  /**
   * Main spooler loop checking pending print jobs.
   */
  async processQueue(): Promise<void> {
    if (PrintQueue.isProcessing) return;
    PrintQueue.isProcessing = true;

    try {
      let pendingJobs = await this.jobRepo.getAllPendingJobs();

      while (pendingJobs.length > 0) {
        for (const job of pendingJobs) {
          await this.processJob(job);
        }
        // Check for any new pending jobs arriving during processing
        pendingJobs = await this.jobRepo.getAllPendingJobs();
      }
    } catch (e) {
      console.error('Spooler processing loop failed:', e);
    } finally {
      PrintQueue.isProcessing = false;
    }
  }

  /**
   * Process a single print job.
   */
  private async processJob(job: PrintJob): Promise<void> {
    // 1. Expiration check
    if (new Date(job.expiresAt).getTime() < Date.now()) {
      job.status = PrintJobStatus.expired;
      job.errorMessage = 'Print job expired in queue.';
      await this.jobRepo.save(job);
      await this.logRepo.add({
        printerId: job.printerId,
        jobId: job.id,
        event: PrinterLogEvent.PRINT_FAILED,
        status: 'warning',
        message: 'Print job expired in queue before output completed.',
      });
      return;
    }

    // 2. Fetch printer settings
    const settings = await this.printerRepo.getById(job.printerId);
    if (!settings || !settings.enabled) {
      job.status = PrintJobStatus.failed;
      job.errorMessage = 'Target printer settings not found or disabled.';
      await this.jobRepo.save(job);
      return;
    }

    // Acquire lock per-printer to ensure single flight execution on hardware
    const releaseLock = await PrinterLock.acquire(job.printerId);

    try {
      job.status = PrintJobStatus.processing;
      await this.jobRepo.save(job);

      await this.logRepo.add({
        printerId: job.printerId,
        jobId: job.id,
        event: PrinterLogEvent.PRINT_STARTED,
        status: 'info',
        message: `Beginning print execution for Job ${job.id}`,
      });

      // Build document and render ESC/POS bytes
      const doc = PrintDocument.fromJSON(job.documentData);
      const bytes = EscPosRenderer.render(doc, settings.paperWidth);

      // Resolve driver from Factory
      const driver = DriverFactory.getDriver(settings.connectionType);

      // Attempt to print with retries
      let attempt = 0;
      let success = false;
      let lastError = '';

      const maxAttempts = settings.autoRetry ? settings.retryAttempts : 1;
      const delayMs = settings.retryDelay * 1000;

      while (attempt < maxAttempts && !success) {
        attempt++;
        job.attempts = attempt;
        await this.jobRepo.save(job);

        try {
          // Verify connection, try to reconnect if disconnected
          const isConnected = await driver.isConnected();
          if (!isConnected) {
            await this.logRepo.add({
              printerId: job.printerId,
              jobId: job.id,
              event: PrinterLogEvent.RECONNECT_STARTED,
              status: 'info',
              message: `Printer disconnected. Reconnecting (Attempt ${attempt}/${maxAttempts})...`,
              attempt,
            });

            // Reconstruct device details for connecting
            await driver.connect({
              id: settings.id,
              name: settings.printerName,
              address: settings.printerAddress,
              connectionType: settings.connectionType,
              connectionState: PrinterHealth.connecting,
              lastSeenAt: new Date().toISOString(),
            });
          }

          // Write data to hardware port
          await driver.write(bytes);
          success = true;
        } catch (e: any) {
          lastError = e.message || e.toString();
          await this.logRepo.add({
            printerId: job.printerId,
            jobId: job.id,
            event: PrinterLogEvent.RETRY_FAILED,
            status: 'warning',
            message: `Attempt ${attempt} failed: ${lastError}`,
            attempt,
          });

          // Wait before retrying
          if (attempt < maxAttempts) {
            await new Promise((resolve) => setTimeout(resolve, delayMs));
          }
        }
      }

      if (success) {
        job.status = PrintJobStatus.completed;
        job.completedAt = new Date().toISOString();
        await this.jobRepo.save(job);

        await this.logRepo.add({
          printerId: job.printerId,
          jobId: job.id,
          event: PrinterLogEvent.PRINT_SUCCESS,
          status: 'success',
          message: `Receipt printed successfully. Ref: ${job.documentReference}`,
        });
      } else {
        job.status = PrintJobStatus.failed;
        job.errorMessage = lastError;
        await this.jobRepo.save(job);

        await this.logRepo.add({
          printerId: job.printerId,
          jobId: job.id,
          event: PrinterLogEvent.PRINT_FAILED,
          status: 'error',
          message: `Print spool failed after ${attempt} attempts: ${lastError}`,
        });
      }
    } catch (e: any) {
      job.status = PrintJobStatus.failed;
      job.errorMessage = e.message || e.toString();
      await this.jobRepo.save(job);

      await this.logRepo.add({
        printerId: job.printerId,
        jobId: job.id,
        event: PrinterLogEvent.PRINT_FAILED,
        status: 'error',
        message: `Unexpected spool exception: ${job.errorMessage}`,
      });
    } finally {
      // Release printer mutex lock
      releaseLock();
    }
  }
}
