/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PrinterSettings, PrinterDevice, PrinterHealth, PrinterConnectionType, PrinterLogEvent } from '../../domain/printer/models';
import { IPrinterRepository, IPrinterLogRepository } from '../../domain/printer/repositories';
import { DriverFactory } from '../../infrastructure/printer/DriverFactory';
import { PrinterPermissionDenied } from '../../domain/printer/failures';
import { PrinterCapabilityProbe } from './PrinterCapabilityProbe';
import { ProbeResult } from '../../domain/printer/capabilities';

export class PrinterManager {
  constructor(
    private readonly printerRepo: IPrinterRepository,
    private readonly logRepo: IPrinterLogRepository
  ) {}

  /**
   * Enforces role-based access control checking for cashmere profiles.
   */
  private checkAuthorization(): void {
    const saved = localStorage.getItem('qr_current_user');
    if (!saved) {
      throw new PrinterPermissionDenied('No active user profile session discovered.');
    }
    const user = JSON.parse(saved);
    if (user.role !== 'cashier') {
      throw new PrinterPermissionDenied(
        `Only Cashier users are authorized to configure and run diagnostics. Current role: ${user.role}`
      );
    }
  }

  /**
   * Discovers and probes devices of a specific connection type.
   */
  async discoverDevices(connectionType: PrinterConnectionType): Promise<{ device: PrinterDevice; probe: ProbeResult }[]> {
    this.checkAuthorization();
    const driver = DriverFactory.getDriver(connectionType);
    
    // Log discovery start
    await this.logRepo.add({
      printerId: 'SYSTEM',
      event: PrinterLogEvent.DISCOVERY_STARTED,
      status: 'info',
      message: `Started scanning for local ${connectionType.toUpperCase()} interfaces...`,
    });

    try {
      const devices = await driver.discover();
      const result: { device: PrinterDevice; probe: ProbeResult }[] = [];

      for (const d of devices) {
        const probe = await PrinterCapabilityProbe.probe(d);
        result.push({ device: d, probe });

        await this.logRepo.add({
          printerId: 'SYSTEM',
          event: PrinterLogEvent.DEVICE_FOUND,
          status: 'info',
          message: `Discovered hardware: ${d.name} (${d.address}) - Compatibility: ${probe}`,
        });
      }

      await this.logRepo.add({
        printerId: 'SYSTEM',
        event: PrinterLogEvent.DISCOVERY_COMPLETED,
        status: 'info',
        message: `Completed ${connectionType.toUpperCase()} scan. Detected ${devices.length} interfaces.`,
      });

      return result;
    } catch (e: any) {
      await this.logRepo.add({
        printerId: 'SYSTEM',
        event: PrinterLogEvent.DISCOVERY_COMPLETED,
        status: 'error',
        message: `Discovery scan interrupted: ${e.message || e}`,
      });
      throw e;
    }
  }

  /**
   * Connects to a physical device.
   */
  async connectDevice(device: PrinterDevice): Promise<void> {
    this.checkAuthorization();
    const driver = DriverFactory.getDriver(device.connectionType);

    await this.logRepo.add({
      printerId: device.id,
      event: PrinterLogEvent.CONNECT_STARTED,
      status: 'info',
      message: `Connecting to hardware port: ${device.name} (${device.address})...`,
    });

    try {
      await driver.connect(device);

      await this.logRepo.add({
        printerId: device.id,
        event: PrinterLogEvent.CONNECTED,
        status: 'success',
        message: `GATT channel established and interface claimed: ${device.name}`,
      });
    } catch (error: any) {
      await this.logRepo.add({
        printerId: device.id,
        event: PrinterLogEvent.CONNECT_FAILED,
        status: 'error',
        message: `GATT claim failed for ${device.name}: ${error.message || error}`,
      });
      throw error;
    }
  }

  /**
   * Disconnects printer.
   */
  async disconnectDevice(connectionType: PrinterConnectionType): Promise<void> {
    this.checkAuthorization();
    const driver = DriverFactory.getDriver(connectionType);
    await driver.disconnect();
    
    await this.logRepo.add({
      printerId: 'SYSTEM',
      event: PrinterLogEvent.DISCONNECTED,
      status: 'warning',
      message: `Disconnected and released ${connectionType.toUpperCase()} driver interface.`,
    });
  }

  /**
   * Perform direct health check query.
   */
  async checkHealth(connectionType: PrinterConnectionType): Promise<PrinterHealth> {
    try {
      const driver = DriverFactory.getDriver(connectionType);
      return await driver.healthCheck();
    } catch (e) {
      return PrinterHealth.error;
    }
  }
}
