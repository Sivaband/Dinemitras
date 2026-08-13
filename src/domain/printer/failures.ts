/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export class PrinterError extends Error {
  constructor(message: string, public readonly code: string) {
    super(message);
    this.name = this.constructor.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class PrinterPermissionDenied extends PrinterError {
  constructor(message: string = 'Authorized cashier privileges required to run printer diagnostics or manage terminals.') {
    super(message, 'PrinterPermissionDenied');
  }
}

export class PrinterNotFound extends PrinterError {
  constructor(message: string = 'The specified printer hardware could not be discovered on this workstation.') {
    super(message, 'PrinterNotFound');
  }
}

export class PrinterConnectionFailed extends PrinterError {
  constructor(message: string = 'Failed to establish connection with thermal printer device.') {
    super(message, 'PrinterConnectionFailed');
  }
}

export class PrinterConnectionTimeout extends PrinterError {
  constructor(message: string = 'Printer connection attempt timed out.') {
    super(message, 'PrinterConnectionTimeout');
  }
}

export class PrinterDisconnected extends PrinterError {
  constructor(message: string = 'Communication channel interrupted: printer disconnected.') {
    super(message, 'PrinterDisconnected');
  }
}

export class PrinterWriteFailed extends PrinterError {
  constructor(message: string = 'Failed to write byte stream to printer interface.') {
    super(message, 'PrinterWriteFailed');
  }
}

export class PrinterNotSupported extends PrinterError {
  constructor(message: string = 'The device structure is incompatible or unsupported by this thermal driver.') {
    super(message, 'PrinterNotSupported');
  }
}

export class PrinterBusy extends PrinterError {
  constructor(message: string = 'Printer is currently busy processing another spool queue.') {
    super(message, 'PrinterBusy');
  }
}

export class PrinterConfigurationInvalid extends PrinterError {
  constructor(message: string = 'Specified cashier terminal settings are invalid or missing required properties.') {
    super(message, 'PrinterConfigurationInvalid');
  }
}
