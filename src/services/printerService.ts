/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { formatIndianCurrency } from '../types';
import { registerPlugin } from '@capacitor/core';

export interface AndroidPrinterPlugin {
  requestBluetoothPermissions(): Promise<{ granted: boolean }>;
  getBluetoothPrinters(): Promise<{ devices: { name: string; address: string; type: 'bluetooth'; bondState: 'BONDED' }[] }>;
  connectBluetooth(options: { address: string }): Promise<void>;
  disconnectBluetooth(options: { address: string }): Promise<void>;
  isBluetoothConnected(options: { address: string }): Promise<{ connected: boolean }>;
  printBluetooth(options: { address: string; dataBase64: string }): Promise<void>;

  getUsbPrinters(): Promise<{ devices: { deviceName: string; productName: string; manufacturerName: string; vendorId: number; productId: number; hasPermission: boolean }[] }>;
  requestUsbPermission(options: { deviceName: string }): Promise<{ granted: boolean }>;
  connectUsb(options: { deviceName: string }): Promise<void>;
  disconnectUsb(options: { deviceName: string }): Promise<void>;
  printUsb(options: { deviceName: string; dataBase64: string }): Promise<void>;
}

export const AndroidPrinter = registerPlugin<AndroidPrinterPlugin>('AndroidPrinter');

export const isAndroidCapacitor = (): boolean => {
  return typeof window !== 'undefined' && (window as any).Capacitor?.getPlatform() === 'android';
};

function arrayBufferToBase64(buffer: Uint8Array): string {
  let binary = '';
  const len = buffer.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(buffer[i]);
  }
  return window.btoa(binary);
}

export class EscPosBuilder {
  private buffer: number[] = [];

  constructor() {
    this.initialize();
  }

  initialize() {
    this.buffer.push(0x1B, 0x40); // ESC @ (Initialize printer)
    return this;
  }

  text(str: string) {
    const encoder = new TextEncoder();
    const bytes = encoder.encode(str);
    this.buffer.push(...Array.from(bytes));
    return this;
  }

  line(str: string = '') {
    this.text(str + '\n');
    return this;
  }

  feed(lines: number = 1) {
    for (let i = 0; i < lines; i++) {
      this.buffer.push(0x0A); // LF
    }
    return this;
  }

  alignCenter() {
    this.buffer.push(0x1B, 0x61, 0x01); // ESC a 1
    return this;
  }

  alignLeft() {
    this.buffer.push(0x1B, 0x61, 0x00); // ESC a 0
    return this;
  }

  alignRight() {
    this.buffer.push(0x1B, 0x61, 0x02); // ESC a 2
    return this;
  }

  bold(enable: boolean) {
    this.buffer.push(0x1B, 0x45, enable ? 1 : 0); // ESC E n
    return this;
  }

  sizeDouble() {
    this.buffer.push(0x1D, 0x21, 0x11); // GS ! 17 (double size)
    return this;
  }

  sizeNormal() {
    this.buffer.push(0x1D, 0x21, 0x00); // GS ! 0
    return this;
  }

  dashedLine(paperSize: '58mm' | '80mm') {
    const width = paperSize === '58mm' ? 32 : 48;
    this.line('-'.repeat(width));
    return this;
  }

  cut() {
    this.buffer.push(0x1D, 0x56, 0x41, 0x03); // GS V 65 3 (feed and cut)
    return this;
  }

  qrCode(data: string) {
    const bytes = new TextEncoder().encode(data);
    const len = bytes.length + 3;
    const lenL = len & 0xFF;
    const lenH = (len >> 8) & 0xFF;

    // 1. Select QR Model (Function 167)
    this.buffer.push(0x1D, 0x28, 0x6B, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00);
    // 2. Set QR Size (Function 169) - size 6 (0x06)
    this.buffer.push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x43, 0x06);
    // 3. Set error correction (Function 170) - level M (0x30)
    this.buffer.push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x44, 0x30);
    // 4. Store QR Data in symbol storage (Function 180)
    this.buffer.push(0x1D, 0x28, 0x6B, lenL, lenH, 0x31, 0x50, 0x30);
    this.buffer.push(...Array.from(bytes));
    // 5. Print QR Code (Function 181)
    this.buffer.push(0x1D, 0x28, 0x6B, 0x03, 0x00, 0x31, 0x51, 0x30);
    return this;
  }

  getBytes() {
    return new Uint8Array(this.buffer);
  }
}

// Global cached connection references to maintain the printer handle
let activeUsbDevice: any = null;
let activeBtCharacteristic: any = null;
let activeBtDevice: any = null;

export const printerService = {
  isUsbSupported() {
    if (isAndroidCapacitor()) return true;
    return 'usb' in navigator;
  },

  isBluetoothSupported() {
    if (isAndroidCapacitor()) return true;
    return 'bluetooth' in navigator;
  },

  async requestUsbDevice(selectedUsbDeviceName?: string): Promise<any> {
    if (isAndroidCapacitor()) {
      const savedSettings = localStorage.getItem('cashier_printer_settings');
      const settingsObj = savedSettings ? JSON.parse(savedSettings) : null;
      const usbDeviceName = selectedUsbDeviceName || settingsObj?.usbDeviceName;

      const res = await AndroidPrinter.getUsbPrinters();
      if (res.devices.length === 0) {
        throw new Error('No USB printers detected. Connect via OTG.');
      }
      if (usbDeviceName) {
        const target = res.devices.find(d => d.deviceName === usbDeviceName);
        if (target) return target;
      }
      return res.devices[0];
    }

    if (!this.isUsbSupported()) {
      throw new Error('WebUSB is not supported in this browser. Use Chrome, Edge, or Opera.');
    }
    const device = await (navigator as any).usb.requestDevice({ filters: [] });
    activeUsbDevice = device;
    return device;
  },

  async connectUsbDevice(device: any): Promise<void> {
    if (isAndroidCapacitor()) {
      const permRes = await AndroidPrinter.requestUsbPermission({ deviceName: device.deviceName });
      if (!permRes.granted) {
        throw new Error('USB Print Permission denied by user.');
      }
      await AndroidPrinter.connectUsb({ deviceName: device.deviceName });
      activeUsbDevice = device.deviceName;
      return;
    }

    await device.open();
    await device.selectConfiguration(1);

    // Find the printer interface (Class 7) and bulk OUT endpoint
    let interfaceNumber = -1;
    let endpointNumber = -1;

    for (const config of device.configurations) {
      for (const iface of config.interfaces) {
        for (const alternate of iface.alternates) {
          if (alternate.interfaceClass === 7) {
            interfaceNumber = iface.interfaceNumber;
            const endpoint = alternate.endpoints.find(
              (ep: any) => ep.direction === 'out' && ep.type === 'bulk'
            );
            if (endpoint) {
              endpointNumber = endpoint.endpointNumber;
              break;
            }
          }
        }
        if (interfaceNumber !== -1) break;
      }
      if (interfaceNumber !== -1) break;
    }

    // Fallback in case class is not 7 (some generic printers report class 0 or class 255)
    if (interfaceNumber === -1) {
      interfaceNumber = 0;
      endpointNumber = 1; // Default endpoint guessing
    }

    try {
      await device.claimInterface(interfaceNumber);
    } catch (e: any) {
      console.warn("Claim interface failed, attempting release first", e);
      try {
        await device.releaseInterface(interfaceNumber);
        await device.claimInterface(interfaceNumber);
      } catch (err: any) {
        throw new Error(`Failed to claim USB printer interface: ${err.message || err}`);
      }
    }

    activeUsbDevice = device;
    (device as any)._printerInterface = interfaceNumber;
    (device as any)._printerEndpoint = endpointNumber;
  },

  async requestBluetoothDevice(selectedBluetoothAddress?: string): Promise<any> {
    if (isAndroidCapacitor()) {
      const savedSettings = localStorage.getItem('cashier_printer_settings');
      const settingsObj = savedSettings ? JSON.parse(savedSettings) : null;
      const bluetoothAddress = selectedBluetoothAddress || settingsObj?.bluetoothAddress;

      await AndroidPrinter.requestBluetoothPermissions();
      const res = await AndroidPrinter.getBluetoothPrinters();
      if (res.devices.length === 0) {
        throw new Error('No paired Bluetooth printers found. Please pair your printer in Android Bluetooth settings first.');
      }
      if (bluetoothAddress) {
        const target = res.devices.find(d => d.address === bluetoothAddress);
        if (target) return target;
      }
      return res.devices[0];
    }

    if (!this.isBluetoothSupported()) {
      throw new Error('Web Bluetooth is not supported in this browser. Use Chrome, Edge, or Opera.');
    }
    const device = await (navigator as any).bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: [
        '000018f0-0000-1000-8000-00805f9b34fb', // Common thermal printer service
        '00001101-0000-1000-8000-00805f9b34fb', // Standard SPP UUID
        '49535343-fe7d-4ae5-8fa9-9fafd205e455', // ISSC BT UUID
        '0000e850-0000-1000-8000-00805f9b34fb', // Custom POS Service
      ],
    });
    activeBtDevice = device;
    return device;
  },

  async connectBluetoothDevice(device: any): Promise<void> {
    if (isAndroidCapacitor()) {
      await AndroidPrinter.connectBluetooth({ address: device.address });
      activeBtDevice = device.address;
      return;
    }

    if (!device.gatt) {
      throw new Error('Device does not support Bluetooth GATT.');
    }
    const server = await device.gatt.connect();

    // Look for write characteristics
    let service;
    const serviceUUIDs = [
      '000018f0-0000-1000-8000-00805f9b34fb',
      '49535343-fe7d-4ae5-8fa9-9fafd205e455',
      '00001101-0000-1000-8000-00805f9b34fb',
      '0000e850-0000-1000-8000-00805f9b34fb',
    ];

    for (const uuid of serviceUUIDs) {
      try {
        service = await server.getPrimaryService(uuid);
        if (service) break;
      } catch (e) {
        // Skip and try next
      }
    }

    if (!service) {
      // Fallback: search all primary services if possible
      try {
        const services = await server.getPrimaryServices();
        service = services[0];
      } catch (err) {
        throw new Error('Could not discover printer primary service.');
      }
    }

    if (!service) {
      throw new Error('GATT Service for thermal printing not found.');
    }

    const characteristics = await service.getCharacteristics();
    const writeChar = characteristics.find(
      (c) => c.properties.write || c.properties.writeWithoutResponse
    );

    if (!writeChar) {
      throw new Error('Write characteristic not found on Bluetooth device.');
    }

    activeBtDevice = device;
    activeBtCharacteristic = writeChar;
  },

  async disconnectAll() {
    if (isAndroidCapacitor()) {
      if (activeUsbDevice) {
        try {
          await AndroidPrinter.disconnectUsb({ deviceName: activeUsbDevice });
        } catch (e) {
          console.warn("Error disconnecting native USB device", e);
        }
        activeUsbDevice = null;
      }
      if (activeBtDevice) {
        try {
          await AndroidPrinter.disconnectBluetooth({ address: activeBtDevice });
        } catch (e) {
          console.warn("Error disconnecting native BT device", e);
        }
        activeBtDevice = null;
      }
      return;
    }

    if (activeUsbDevice) {
      try {
        const iface = (activeUsbDevice as any)._printerInterface || 0;
        await activeUsbDevice.releaseInterface(iface);
        await activeUsbDevice.close();
      } catch (e) {
        console.warn("Error disconnecting USB device", e);
      }
      activeUsbDevice = null;
    }

    if (activeBtDevice && activeBtDevice.gatt && activeBtDevice.gatt.connected) {
      try {
        activeBtDevice.gatt.disconnect();
      } catch (e) {
        console.warn("Error disconnecting BT device", e);
      }
      activeBtDevice = null;
      activeBtCharacteristic = null;
    }
  },

  async sendRawData(data: Uint8Array, type: 'usb' | 'bluetooth' | 'lan'): Promise<void> {
    if (isAndroidCapacitor()) {
      const base64Data = arrayBufferToBase64(data);
      if (type === 'usb') {
        if (!activeUsbDevice) {
          throw new Error('USB Printer is not connected.');
        }
        await AndroidPrinter.printUsb({ deviceName: activeUsbDevice, dataBase64: base64Data });
      } else if (type === 'bluetooth') {
        if (!activeBtDevice) {
          throw new Error('Bluetooth Printer is not connected.');
        }
        await AndroidPrinter.printBluetooth({ address: activeBtDevice, dataBase64: base64Data });
      }
      return;
    }

    if (type === 'usb') {
      if (!activeUsbDevice) {
        throw new Error('USB Printer is not connected.');
      }
      const endpoint = (activeUsbDevice as any)._printerEndpoint || 1;
      await activeUsbDevice.transferOut(endpoint, data);
    } else if (type === 'bluetooth') {
      if (!activeBtCharacteristic) {
        throw new Error('Bluetooth Printer is not connected.');
      }
      
      // Write in chunks (max MTU of 20 bytes is standard and safest for general receipt printers)
      const chunkSize = 20;
      for (let i = 0; i < data.length; i += chunkSize) {
        const chunk = data.slice(i, i + chunkSize);
        await activeBtCharacteristic.writeValueWithoutResponse(chunk);
        // Delay to prevent buffer overflow on thermal printer Bluetooth chips
        await new Promise((r) => setTimeout(r, 15));
      }
    } else if (type === 'lan') {
      // Browsers cannot connect directly to raw TCP sockets due to sandbox restrictions.
      // We log a warning and fallback to browser window.print() or show a mock receipt.
      console.warn('Direct raw TCP socket connections on port 9100 are not supported in standard browsers.');
      throw new Error(
        'Network (LAN) printing directly from a browser is disabled due to browser security restrictions. Please use USB or Bluetooth connection types.'
      );
    }
  },

  buildReceiptBytes(receipt: any, settings: any, restName: string, currencySymbol: string): Uint8Array {
    const builder = new EscPosBuilder();
    const paperSize = settings.paperSize || '80mm';
    const paperWidth = paperSize === '58mm' ? 32 : 48;

    builder.initialize();
    builder.alignCenter();

    // 1. Logo & Restaurant Name
    if (settings.printLogo) {
      builder.bold(true).sizeDouble();
      builder.line('DINEMITRAS');
      builder.sizeNormal().bold(false);
    }
    
    builder.bold(true).sizeDouble();
    builder.line(restName);
    builder.sizeNormal().bold(false);
    builder.line('Receipt / Bill Invoice');
    builder.dashedLine(paperSize);

    // 2. Metadata details
    builder.alignLeft();
    builder.line(`Bill No: ${receipt.billNumber || receipt.id.substring(0, 8)}`);
    builder.line(`Date: ${new Date(receipt.createdAt || Date.now()).toLocaleString()}`);
    builder.line(`Table: Table ${receipt.tableNumber || '01'}`);
    builder.dashedLine(paperSize);

    // 3. Columns Header
    // 58mm = 32 chars, 80mm = 48 chars
    if (paperSize === '58mm') {
      // Format: ITEM          QTY  PRICE
      builder.line('ITEM          QTY  PRICE');
    } else {
      // Format: ITEM                         QTY    PRICE   TOTAL
      builder.line('ITEM                         QTY    PRICE   TOTAL');
    }
    builder.dashedLine(paperSize);

    // 4. Print Order Items
    const items = receipt.items || receipt.details?.sessOrders?.flatMap((o: any) => o.items) || [];
    items.forEach((item: any) => {
      const name = item.name.substring(0, paperSize === '58mm' ? 14 : 26);
      const qty = item.quantity.toString();
      const unitPrice = item.price || item.unitPrice || 0;
      const priceStr = formatIndianCurrency(unitPrice, currencySymbol);
      const totalStr = formatIndianCurrency(unitPrice * item.quantity, currencySymbol);

      if (paperSize === '58mm') {
        const spacesItem = 15 - name.length;
        const spacesQty = 5 - qty.length;
        builder.line(`${name}${' '.repeat(spacesItem)}${qty}${' '.repeat(spacesQty)}${totalStr}`);
      } else {
        const spacesItem = 28 - name.length;
        const spacesQty = 7 - qty.length;
        const spacesPrice = 8 - priceStr.length;
        builder.line(`${name}${' '.repeat(spacesItem)}${qty}${' '.repeat(spacesQty)}${priceStr}${' '.repeat(spacesPrice)}${totalStr}`);
      }
    });

    builder.dashedLine(paperSize);

    // 5. Total pricing
    builder.alignRight();
    const printRow = (label: string, value: number) => {
      const valStr = formatIndianCurrency(value, currencySymbol);
      builder.line(`${label}: ${valStr}`);
    };

    if (receipt.subtotal) printRow('Subtotal', receipt.subtotal);
    if (receipt.couponDiscountAmount) printRow('Coupon Discount', -receipt.couponDiscountAmount);
    if (receipt.discountAmount) printRow('Discount', -receipt.discountAmount);
    if (receipt.gstAmount) printRow('GST', receipt.gstAmount);
    if (receipt.serviceChargeAmount) printRow('Service Charge', receipt.serviceChargeAmount);
    
    builder.bold(true);
    builder.line(`Grand Total: ${formatIndianCurrency(receipt.grandTotal || receipt.totalAmount || 0, currencySymbol)}`);
    builder.bold(false);
    builder.dashedLine(paperSize);

    // 6. GST details
    if (settings.printGst) {
      builder.alignCenter();
      builder.line('GSTIN: 27AAAAA1111A1Z1');
      builder.line('FSSAI: 10020011000123');
      builder.dashedLine(paperSize);
    }

    // 7. QR Code for payment
    if (settings.printQr) {
      builder.alignCenter();
      builder.line('Scan to pay UPI');
      builder.feed(1);
      // UPI QR Code url fallback
      const paymentUrl = `upi://pay?pa=dinemitras@upi&pn=DineMitras&am=${receipt.grandTotal || receipt.totalAmount}&cu=INR`;
      builder.qrCode(paymentUrl);
      builder.feed(1);
    }

    // 8. Thank you note
    builder.alignCenter();
    builder.line('Thank you for dining with us!');
    builder.line('Powered by Dinemitras');
    builder.feed(4); // Extra spacing to ensure it clears the tearing blade
    builder.cut();

    return builder.getBytes();
  },

  buildTestPageBytes(settings: any, restName: string, currencySymbol: string): Uint8Array {
    const builder = new EscPosBuilder();
    const paperSize = settings.paperSize || '80mm';

    builder.initialize();
    builder.alignCenter();

    if (settings.printLogo) {
      builder.bold(true).sizeDouble();
      builder.line('DINEMITRAS');
      builder.sizeNormal().bold(false);
    }

    builder.bold(true).sizeDouble();
    builder.line(restName);
    builder.sizeNormal().bold(false);
    builder.line('Local Cashier Station Printer Test');
    builder.dashedLine(paperSize);

    builder.alignLeft();
    builder.line('TERMINAL:       CASHIER-STATION-01');
    builder.line(`INTERFACE:      ${settings.connectionType.toUpperCase()} (${paperSize})`);
    builder.line(`PRINTER STAT:   CONNECTED`);
    builder.line(`DATE:           ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`);
    builder.dashedLine(paperSize);

    builder.alignCenter();
    builder.bold(true);
    builder.line('*** SELF-TEST PAGE PRINTED ***');
    builder.bold(false);
    builder.dashedLine(paperSize);

    if (settings.printGst) {
      builder.line('GSTIN: 27AAAAA1111A1Z1');
      builder.line('FSSAI: 10020011000123');
      builder.dashedLine(paperSize);
    }

    builder.line('Hardware connection is fully functional.');
    builder.line('Thank you!');
    builder.dashedLine(paperSize);

    if (settings.printQr) {
      builder.line('DIAGNOSTIC QR LINK');
      builder.feed(1);
      builder.qrCode('https://dinemitras.com/support');
      builder.feed(1);
    }

    builder.feed(4);
    builder.cut();

    return builder.getBytes();
  },

  printHtml(htmlContent: string) {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.width = '0px';
    iframe.style.height = '0px';
    iframe.style.border = '0px';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document || iframe.contentDocument;
    if (doc) {
      doc.write(`
        <html>
          <head>
            <title>Print Receipt</title>
            <style>
              @page {
                margin: 0;
              }
              body {
                font-family: monospace;
                font-size: 11px;
                color: black;
                margin: 0;
                padding: 4mm;
                width: 100%;
                box-sizing: border-box;
              }
              .text-center { text-align: center; }
              .font-bold { font-weight: bold; }
              .dashed-line { border-top: 1px dashed black; margin: 6px 0; }
              .flex-between { display: flex; justify-content: space-between; margin: 3px 0; }
              table { width: 100%; border-collapse: collapse; margin-top: 4px; }
              th, td { text-align: left; padding: 3px 0; font-size: 11px; }
              .text-right { text-align: right; }
              img { max-width: 90px; height: auto; margin-top: 5px; }
            </style>
          </head>
          <body>
            ${htmlContent}
            <script>
              window.onload = function() {
                window.print();
                setTimeout(() => {
                  window.frameElement.remove();
                }, 1000);
              };
            </script>
          </body>
        </html>
      `);
      doc.close();
    }
  },

  buildReceiptHtml(receipt: any, settings: any, restName: string, currencySymbol: string): string {
    const items = receipt.items || receipt.details?.sessOrders?.flatMap((o: any) => o.items) || [];
    
    return `
      ${settings.printLogo ? `<div class="text-center font-bold" style="font-size: 13px; letter-spacing: 1px;">DINEMITRAS</div>` : ''}
      <div class="text-center font-bold" style="font-size: 12px; margin-top: 2px;">${restName}</div>
      <div class="text-center" style="font-size: 9px; margin-bottom: 4px; color: #555;">Receipt / Bill Invoice</div>
      <div class="dashed-line"></div>
      
      <div class="flex-between"><span>Bill No:</span><span class="font-bold">${receipt.billNumber || receipt.id.substring(0, 8)}</span></div>
      <div class="flex-between"><span>Date:</span><span>${new Date(receipt.createdAt || Date.now()).toLocaleString()}</span></div>
      <div class="flex-between"><span>Table:</span><span class="font-bold">Table ${receipt.tableNumber || '01'}</span></div>
      <div class="dashed-line"></div>
      
      <table>
        <thead>
          <tr style="border-bottom: 1px dashed black;">
            <th style="width: 50%;">ITEM</th>
            <th style="width: 15%; text-align: center;">QTY</th>
            <th style="width: 35%; text-align: right;">TOTAL</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((item: any) => `
            <tr>
              <td>${item.name}</td>
              <td style="text-align: center;">${item.quantity}</td>
              <td style="text-align: right;">${formatIndianCurrency((item.price || item.unitPrice || 0) * item.quantity, currencySymbol)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div class="dashed-line"></div>
      
      <div style="margin-left: 20%;">
        ${receipt.subtotal ? `<div class="flex-between"><span>Subtotal:</span><span>${formatIndianCurrency(receipt.subtotal, currencySymbol)}</span></div>` : ''}
        ${receipt.couponDiscountAmount ? `<div class="flex-between"><span>Coupon Discount:</span><span>-${formatIndianCurrency(receipt.couponDiscountAmount, currencySymbol)}</span></div>` : ''}
        ${receipt.discountAmount ? `<div class="flex-between"><span>Discount:</span><span>-${formatIndianCurrency(receipt.discountAmount, currencySymbol)}</span></div>` : ''}
        ${receipt.gstAmount ? `<div class="flex-between"><span>GST:</span><span>${formatIndianCurrency(receipt.gstAmount, currencySymbol)}</span></div>` : ''}
        ${receipt.serviceChargeAmount ? `<div class="flex-between"><span>Service Charge:</span><span>${formatIndianCurrency(receipt.serviceChargeAmount, currencySymbol)}</span></div>` : ''}
        <div class="flex-between font-bold" style="font-size: 12px; border-top: 1px dashed black; padding-top: 4px; margin-top: 4px;">
          <span>Grand Total:</span>
          <span>${formatIndianCurrency(receipt.grandTotal || receipt.totalAmount || 0, currencySymbol)}</span>
        </div>
      </div>
      <div class="dashed-line"></div>
      
      ${settings.printGst ? `
        <div class="text-center" style="font-size: 9px; line-height: 1.3;">
          <div>GSTIN: 27AAAAA1111A1Z1</div>
          <div>FSSAI: 10020011000123</div>
          <div class="dashed-line"></div>
        </div>
      ` : ''}
      
      <div class="text-center" style="font-size: 9px; margin-top: 5px;">
        <div>Thank you for dining with us!</div>
        <div style="font-weight: bold; margin-top: 2px;">Powered by Dinemitras</div>
      </div>
    `;
  },

  buildTestPageHtml(settings: any, restName: string, currencySymbol: string): string {
    const paperSize = settings.paperSize || '80mm';
    return `
      ${settings.printLogo ? `<div class="text-center font-bold" style="font-size: 13px; letter-spacing: 1px;">DINEMITRAS</div>` : ''}
      <div class="text-center font-bold" style="font-size: 12px;">${restName}</div>
      <div class="text-center" style="font-size: 9px; color: #555;">Local Cashier Station Printer Test</div>
      <div class="dashed-line"></div>
      
      <div class="flex-between"><span>TERMINAL:</span><span class="font-bold">CASHIER-STATION-01</span></div>
      <div class="flex-between"><span>INTERFACE:</span><span>SYSTEM PRINTER (${paperSize})</span></div>
      <div class="flex-between"><span>PRINTER STAT:</span><span class="font-bold text-center">CONNECTED</span></div>
      <div class="flex-between"><span>DATE:</span><span>${new Date().toLocaleString()}</span></div>
      <div class="dashed-line"></div>
      
      <div class="text-center font-bold" style="font-size: 11px; margin: 5px 0;">*** SELF-TEST PAGE PRINTED ***</div>
      <div class="dashed-line"></div>
      
      ${settings.printGst ? `
        <div class="text-center" style="font-size: 9px;">
          <div>GSTIN: 27AAAAA1111A1Z1</div>
          <div>FSSAI: 10020011000123</div>
          <div class="dashed-line"></div>
        </div>
      ` : ''}
      
      <div class="text-center" style="font-size: 9px;">
        <div>Hardware connection is fully functional.</div>
        <div style="font-weight: bold; margin-top: 2px;">Thank you!</div>
      </div>
    `;
  }
};

