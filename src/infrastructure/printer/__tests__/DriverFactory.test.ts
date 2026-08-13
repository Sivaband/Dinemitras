/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { describe, it, expect } from 'vitest';
import { DriverFactory } from '../DriverFactory';
import { PrinterConnectionType } from '../../../domain/printer/models';
import { BluetoothPrinterDriver } from '../bluetooth/BluetoothPrinterDriver';
import { UsbPrinterDriver } from '../usb/UsbPrinterDriver';
import { NetworkPrinterDriver } from '../network/NetworkPrinterDriver';

describe('DriverFactory Resolution', () => {
  it('should resolve BluetoothDriver for bluetooth connection type', () => {
    const driver = DriverFactory.getDriver(PrinterConnectionType.bluetooth);
    expect(driver).toBeInstanceOf(BluetoothPrinterDriver);
  });

  it('should resolve UsbDriver for usb connection type', () => {
    const driver = DriverFactory.getDriver(PrinterConnectionType.usb);
    expect(driver).toBeInstanceOf(UsbPrinterDriver);
  });

  it('should resolve NetworkDriver for network connection type', () => {
    const driver = DriverFactory.getDriver(PrinterConnectionType.network);
    expect(driver).toBeInstanceOf(NetworkPrinterDriver);
  });
});
