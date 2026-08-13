/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  PrinterSettings,
  PrinterDevice,
  PrinterHealth,
  PrinterConnectionType,
  PrinterRole,
  PrinterLog,
} from '../../domain/printer/models';
import { ProbeResult } from '../../domain/printer/capabilities';
import { PrinterRepository } from '../../data/printer/PrinterRepository';
import { PrinterLogRepository } from '../../data/printer/PrinterLogRepository';
import { PrinterManager } from '../../application/printer/PrinterManager';
import { PrintQueue } from '../../application/printer/PrintQueue';
import { PrintJobRepository } from '../../data/printer/PrintJobRepository';
import { PrinterDeviceCard } from './PrinterDeviceCard';
import { ConfiguredPrinterCard } from './ConfiguredPrinterCard';
import { PrinterLogs } from './PrinterLogs';
import { PrintDocument } from '../../application/printer/PrintDocument';
import {
  RefreshCw,
  Settings2,
  ListRestart,
  Plus,
  X,
  FileCheck,
} from 'lucide-react';

interface PrinterDiagnosticsScreenProps {
  cashierId: string;
  terminalId: string;
  activeRest: {
    name: string;
    currency: string;
  };
}

export const PrinterDiagnosticsScreen: React.FC<PrinterDiagnosticsScreenProps> = ({
  cashierId,
  terminalId,
  activeRest,
}) => {
  // 1. Core layer instantiations
  const printerRepo = useMemo(() => new PrinterRepository(), []);
  const logRepo = useMemo(() => new PrinterLogRepository(), []);
  const jobRepo = useMemo(() => new PrintJobRepository(), []);
  const printerManager = useMemo(() => new PrinterManager(printerRepo, logRepo), [printerRepo, logRepo]);
  const printQueue = useMemo(() => new PrintQueue(jobRepo, logRepo, printerRepo), [jobRepo, logRepo, printerRepo]);

  // 2. Component states
  const [connectionTab, setConnectionTab] = useState<PrinterConnectionType>(PrinterConnectionType.usb);
  
  // Retry configurations (load from default settings if no printer selected yet)
  const [autoRetry, setAutoRetry] = useState(true);
  const [retryAttempts, setRetryAttempts] = useState(3);
  const [retryDelay, setRetryDelay] = useState(2);

  // Discovery lists
  const [discoveredDevices, setDiscoveredDevices] = useState<{ device: PrinterDevice; probe: ProbeResult }[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [scanningError, setScanningError] = useState<string | null>(null);

  // Connection management
  const [connectingDeviceId, setConnectingDeviceId] = useState<string | null>(null);
  const [setupOverlayDevice, setSetupOverlayDevice] = useState<PrinterDevice | null>(null);
  
  // Configured states
  const [setupRole, setSetupRole] = useState<PrinterRole>(PrinterRole.receipt);
  const [setupPaperWidth, setSetupPaperWidth] = useState<'58mm' | '80mm'>('80mm');
  const [setupIsDefault, setSetupIsDefault] = useState(true);

  // Configured printers lists & health tracking
  const [configuredPrinters, setConfiguredPrinters] = useState<PrinterSettings[]>([]);
  const [printerStatuses, setPrinterStatuses] = useState<Record<string, PrinterHealth>>({});
  
  // Audit log list
  const [logs, setLogs] = useState<PrinterLog[]>([]);

  // 3. Data fetching callbacks
  const loadConfiguredPrinters = useCallback(async () => {
    try {
      const list = await printerRepo.getByCashierAndTerminal(cashierId, terminalId);
      setConfiguredPrinters(list);

      // Perform health check on each configured printer
      const statuses: Record<string, PrinterHealth> = {};
      for (const p of list) {
        statuses[p.id] = await printerManager.checkHealth(p.connectionType);
      }
      setPrinterStatuses(statuses);
    } catch (e) {
      console.error('Failed to load configured printers', e);
    }
  }, [printerRepo, cashierId, terminalId, printerManager]);

  const loadLogs = useCallback(async () => {
    try {
      // Fetch system logs or logs of configured printers
      const list: PrinterLog[] = [];
      const systemLogs = await logRepo.getByPrinter('SYSTEM', 30);
      list.push(...systemLogs);

      for (const p of configuredPrinters) {
        const printerLogs = await logRepo.getByPrinter(p.id, 15);
        list.push(...printerLogs);
      }

      // Sort descending by timestamp
      list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setLogs(list.slice(0, 50));
    } catch (e) {
      console.error('Failed to load diagnostics logs', e);
    }
  }, [logRepo, configuredPrinters]);

  // Load configured printers and logs on mount
  useEffect(() => {
    loadConfiguredPrinters().then();
  }, [loadConfiguredPrinters]);

  useEffect(() => {
    loadLogs().then();
    // Poll logs every 2 seconds for real-time console tracing
    const interval = setInterval(() => loadLogs(), 2000);
    return () => clearInterval(interval);
  }, [loadLogs]);

  // Sync settings-wide retry adjustments to state
  useEffect(() => {
    if (configuredPrinters.length > 0) {
      // Load retry policies from default printer if present
      const defaultPrinter = configuredPrinters.find((p) => p.isDefault) || configuredPrinters[0];
      setAutoRetry(defaultPrinter.autoRetry);
      setRetryAttempts(defaultPrinter.retryAttempts);
      setRetryDelay(defaultPrinter.retryDelay);
    }
  }, [configuredPrinters]);

  // 4. Hardware discovery action
  const handleDiscover = async () => {
    setIsScanning(true);
    setScanningError(null);
    setDiscoveredDevices([]);

    try {
      const results = await printerManager.discoverDevices(connectionTab);
      setDiscoveredDevices(results);
    } catch (e: any) {
      setScanningError(e.message || e.toString());
    } finally {
      setIsScanning(false);
    }
  };

  // Run discovery automatically on tab switch
  useEffect(() => {
    handleDiscover().then();
  }, [connectionTab]);

  // 5. Connection Overlay Trigger
  const handleStartConnect = (device: PrinterDevice) => {
    setSetupOverlayDevice(device);
  };

  // Confirms connection, saves settings to IndexedDB
  const handleSaveSetup = async () => {
    if (!setupOverlayDevice) return;
    const device = setupOverlayDevice;
    setConnectingDeviceId(device.id);
    setSetupOverlayDevice(null);

    try {
      // 1. Hardware GATT connect
      await printerManager.connectDevice(device);

      // 2. Persist configurations
      const newSettings: PrinterSettings = {
        id: `print_${Date.now()}`,
        cashierId,
        terminalId,
        printerName: device.name,
        printerAddress: device.address,
        connectionType: device.connectionType,
        printerRole: setupRole,
        paperWidth: setupPaperWidth,
        isDefault: setupIsDefault,
        autoRetry,
        retryAttempts,
        retryDelay,
        enabled: true,
        lastConnectedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Handle default toggling: disable other defaults if this is default
      if (setupIsDefault) {
        for (const p of configuredPrinters) {
          if (p.isDefault) {
            p.isDefault = false;
            await printerRepo.save(p);
          }
        }
      }

      await printerRepo.save(newSettings);
      await loadConfiguredPrinters();
    } catch (e: any) {
      alert(`Connection failed: ${e.message || e}`);
    } finally {
      setConnectingDeviceId(null);
    }
  };

  // 6. Test Print Trigger (Queued flow)
  const handleTestPrint = async (settings: PrinterSettings) => {
    try {
      const doc = new PrintDocument();
      doc.text('DINEMITRAS POS', { align: 'center', bold: true, size: 'double' })
         .text(activeRest.name, { align: 'center', bold: true })
         .text('Local Cashier Station Printer Test', { align: 'center', size: 'normal' })
         .divider('-')
         .text(`TERMINAL:  ${terminalId}`)
         .text(`INTERFACE: ${settings.connectionType.toUpperCase()} (${settings.paperWidth})`)
         .text(`ROLE:      ${settings.printerRole.toUpperCase()}`)
         .text(`DATE:      ${new Date().toLocaleString()}`)
         .divider('-')
         .text('*** SELF-TEST PAGE PRINTED ***', { align: 'center', bold: true })
         .divider('-')
         .text('Hardware connection is fully functional.', { align: 'center' })
         .text('Thank you!', { align: 'center', bold: true })
         .feed(3)
         .cut();

      await printQueue.enqueue(
        settings.id,
        cashierId,
        'TEST-PAGE',
        `TEST-${Date.now()}`,
        doc.toJSON()
      );
    } catch (e: any) {
      alert(`Test print queue failed: ${e.message || e}`);
    }
  };

  // 7. Disconnect Action
  const handleDisconnect = async (settings: PrinterSettings) => {
    if (!confirm(`Are you sure you want to disconnect and delete ${settings.printerName}?`)) return;

    try {
      await printerManager.disconnectDevice(settings.connectionType);
      await printerRepo.delete(settings.id);
      await loadConfiguredPrinters();
    } catch (e: any) {
      alert(`Disconnect failed: ${e.message || e}`);
    }
  };

  // Toggle enabled state
  const handleToggleEnabled = async (settings: PrinterSettings) => {
    const updated = { ...settings, enabled: !settings.enabled };
    await printerRepo.save(updated);
    await loadConfiguredPrinters();
  };

  // Update retry settings in database for all configured printers
  const handleSaveRetrySettings = async () => {
    try {
      for (const p of configuredPrinters) {
        const updated = {
          ...p,
          autoRetry,
          retryAttempts,
          retryDelay,
        };
        await printerRepo.save(updated);
      }
      alert('Retry configurations saved successfully!');
      await loadConfiguredPrinters();
    } catch (e: any) {
      alert(`Save failed: ${e.message || e}`);
    }
  };

  const handleClearLogs = async () => {
    await logRepo.clear('SYSTEM');
    for (const p of configuredPrinters) {
      await logRepo.clear(p.id);
    }
    await loadLogs();
  };

  // Segment discovery listings
  const usbDevices = discoveredDevices.filter(d => d.device.connectionType === PrinterConnectionType.usb);
  const bluetoothDevices = discoveredDevices.filter(d => d.device.connectionType === PrinterConnectionType.bluetooth);

  // Compatible bluetooth printers count (SUPPORTED or UNKNOWN)
  const compatibleBluetoothPrinters = bluetoothDevices.filter(d => d.probe !== ProbeResult.UNSUPPORTED);

  return (
    <div className="space-y-6">
      {/* 1. RETRY CONFIGURATIONS PANEL */}
      <div className="bg-[#11131e]/80 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
        <div className="flex justify-between items-center border-b border-slate-800/60 pb-3 select-none">
          <div className="flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-indigo-400" />
            <h4 className="text-[11.5px] font-black text-white uppercase tracking-wider">Queue Retry & Reconnect Policy</h4>
          </div>
          <button
            onClick={handleSaveRetrySettings}
            className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-955 hover:bg-amber-400 transition text-[9px] font-black uppercase tracking-wider shadow active:scale-95"
          >
            Apply Spool Policy
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="flex items-center justify-between bg-slate-955 border border-slate-855 px-4 py-3 rounded-xl">
            <div className="flex flex-col select-none">
              <span className="text-[10px] text-white font-extrabold uppercase">Auto Retry on Disconnect</span>
              <span className="text-[7.5px] text-slate-550">Automatic printer reconnect</span>
            </div>
            <input
              type="checkbox"
              checked={autoRetry}
              onChange={(e) => setAutoRetry(e.target.checked)}
              className="w-4 h-4 text-amber-500 rounded focus:ring-amber-500 bg-slate-900 border-slate-800 border cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between bg-slate-955 border border-slate-855 px-4 py-2.5 rounded-xl select-none">
            <div className="flex flex-col">
              <span className="text-[10px] text-white font-extrabold uppercase">Retry Attempts</span>
              <span className="text-[7.5px] text-slate-550">Number of connection retries</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRetryAttempts(Math.max(1, retryAttempts - 1))}
                className="w-6 h-6 rounded bg-slate-900 hover:bg-slate-850 flex items-center justify-center font-bold text-xs border border-slate-800 cursor-pointer"
              >
                -
              </button>
              <span className="text-xs font-mono font-bold w-4 text-center">{retryAttempts}</span>
              <button
                type="button"
                onClick={() => setRetryAttempts(Math.min(10, retryAttempts + 1))}
                className="w-6 h-6 rounded bg-slate-900 hover:bg-slate-850 flex items-center justify-center font-bold text-xs border border-slate-800 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between bg-slate-955 border border-slate-855 px-4 py-2.5 rounded-xl select-none">
            <div className="flex flex-col">
              <span className="text-[10px] text-white font-extrabold uppercase">Retry Delay (seconds)</span>
              <span className="text-[7.5px] text-slate-550">Backoff interval between runs</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRetryDelay(Math.max(1, retryDelay - 1))}
                className="w-6 h-6 rounded bg-slate-900 hover:bg-slate-850 flex items-center justify-center font-bold text-xs border border-slate-800 cursor-pointer"
              >
                -
              </button>
              <span className="text-xs font-mono font-bold w-4 text-center">{retryDelay}s</span>
              <button
                type="button"
                onClick={() => setRetryDelay(Math.min(30, retryDelay + 1))}
                className="w-6 h-6 rounded bg-slate-900 hover:bg-slate-850 flex items-center justify-center font-bold text-xs border border-slate-800 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. CONFIGURED PRINTERS */}
      <div className="space-y-3">
        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Configured Cashier Terminals</h4>
        {configuredPrinters.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {configuredPrinters.map((p) => (
              <ConfiguredPrinterCard
                key={p.id}
                settings={p}
                status={printerStatuses[p.id] || PrinterHealth.disconnected}
                onTestPrint={handleTestPrint}
                onDisconnect={handleDisconnect}
                onToggleEnabled={handleToggleEnabled}
              />
            ))}
          </div>
        ) : (
          <div className="bg-[#11131e]/50 border border-slate-850 border-dashed rounded-2xl p-6 text-center select-none">
            <span className="text-[10px] text-slate-400 font-mono block font-bold">No hardware terminals configured</span>
            <p className="text-[8.5px] text-slate-550 mt-1">Discover compatible USB or Bluetooth printers below to add configured endpoints.</p>
          </div>
        )}
      </div>

      {/* 3. DEVICE DISCOVERY & SCANNING */}
      <div className="bg-[#11131e]/80 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800/60 pb-3 gap-3">
          {/* Segmented Control */}
          <div className="flex bg-slate-950 p-1 border border-slate-850 rounded-xl select-none text-[9.5px] font-black uppercase tracking-wider">
            <button
              onClick={() => setConnectionTab(PrinterConnectionType.usb)}
              className={`px-4 py-2 rounded-lg transition cursor-pointer ${
                connectionTab === PrinterConnectionType.usb
                  ? 'bg-slate-800 text-white shadow'
                  : 'text-slate-500 hover:text-slate-350'
              }`}
            >
              USB / Windows
            </button>
            <button
              onClick={() => setConnectionTab(PrinterConnectionType.bluetooth)}
              className={`px-4 py-2 rounded-lg transition cursor-pointer ${
                connectionTab === PrinterConnectionType.bluetooth
                  ? 'bg-slate-800 text-white shadow'
                  : 'text-slate-500 hover:text-slate-350'
              }`}
            >
              Bluetooth Classic / BLE
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[9.5px] font-mono text-slate-400">
              {connectionTab === PrinterConnectionType.usb ? (
                <>Detected Devices: <strong className="text-white">{usbDevices.length}</strong></>
              ) : (
                <>
                  Detected Devices: <strong className="text-white">{bluetoothDevices.length}</strong> • Compatible:{' '}
                  <strong className="text-indigo-400">{compatibleBluetoothPrinters.length}</strong>
                </>
              )}
            </span>
            
            <button
              onClick={handleDiscover}
              disabled={isScanning}
              className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 transition flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider shadow cursor-pointer active:scale-95"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin text-amber-500' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Discovery listings */}
        <div className="space-y-2">
          {isScanning ? (
            <div className="bg-slate-950/20 border border-slate-900 rounded-xl p-8 text-center flex flex-col items-center justify-center space-y-2 select-none">
              <RefreshCw className="w-6 h-6 animate-spin text-indigo-400" />
              <span className="text-[10px] font-bold text-slate-400 font-mono uppercase">Scanning for devices...</span>
              <p className="text-[8px] text-slate-500">Checking device classes, properties, and interface claims.</p>
            </div>
          ) : scanningError ? (
            <div className="bg-rose-950/5 border border-rose-900/40 rounded-xl p-6 text-center select-none">
              <span className="text-[10px] font-bold text-rose-450 block font-mono">Discovery Error</span>
              <p className="text-[9px] text-slate-400 mt-1">{scanningError}</p>
            </div>
          ) : discoveredDevices.length > 0 ? (
            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {discoveredDevices.map((d) => (
                <PrinterDeviceCard
                  key={d.device.id}
                  device={d.device}
                  probeResult={d.probe}
                  onConnect={handleStartConnect}
                  isConnecting={connectingDeviceId === d.device.id}
                />
              ))}
            </div>
          ) : (
            <div className="bg-slate-955/20 border border-slate-900 border-dashed rounded-xl p-6 text-center select-none animate-fade-in">
              <span className="text-[10px] font-bold text-slate-400 block font-mono">No hardware devices scanned</span>
              <p className="text-[8.5px] text-slate-500 mt-1">
                Authorize permissions or verify printer power and click Refresh to scan.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 4. DIAGNOSTICS LOGS */}
      <PrinterLogs logs={logs} onClear={handleClearLogs} />

      {/* 5. PRINTER SETUP MODAL */}
      {setupOverlayDevice && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl w-full max-w-sm space-y-4 shadow-2xl relative animate-fade-in">
            <button
              onClick={() => setSetupOverlayDevice(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1 select-none">
              <div className="w-10 h-10 bg-indigo-500/10 border border-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-400 mb-2">
                <FileCheck className="w-5 h-5 animate-pulse" />
              </div>
              <h3 className="text-xs font-black text-white uppercase tracking-wider">Configure Terminal Endpoint</h3>
              <p className="text-[9px] text-slate-400 font-mono">Assign role and properties for: {setupOverlayDevice.name}</p>
            </div>

            <div className="space-y-3 text-[9.5px]">
              <div>
                <label className="text-[9px] text-slate-455 font-bold uppercase block mb-1">Printer Role</label>
                <select
                  value={setupRole}
                  onChange={(e) => setSetupRole(e.target.value as PrinterRole)}
                  className="w-full bg-slate-955 border border-slate-850 rounded-xl px-3 py-2 text-white outline-none focus:border-amber-500 text-xs uppercase font-mono font-bold"
                >
                  <option value={PrinterRole.receipt}>Receipt Printer</option>
                  <option value={PrinterRole.kitchen}>Kitchen Printer (KOT)</option>
                  <option value={PrinterRole.bar}>Bar Printer</option>
                  <option value={PrinterRole.label}>Label Printer</option>
                </select>
              </div>

              <div>
                <label className="text-[9px] text-slate-455 font-bold uppercase block mb-1">Paper Width</label>
                <div className="grid grid-cols-2 gap-2 bg-slate-955 p-1 rounded-xl border border-slate-850 select-none">
                  <button
                    type="button"
                    onClick={() => setSetupPaperWidth('58mm')}
                    className={`py-1.5 rounded-lg text-[9.5px] font-black uppercase cursor-pointer transition ${
                      setupPaperWidth === '58mm' ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:text-white'
                    }`}
                  >
                    58mm
                  </button>
                  <button
                    type="button"
                    onClick={() => setSetupPaperWidth('80mm')}
                    className={`py-1.5 rounded-lg text-[9.5px] font-black uppercase cursor-pointer transition ${
                      setupPaperWidth === '80mm' ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:text-white'
                    }`}
                  >
                    80mm
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between bg-slate-955 border border-slate-855 px-3 py-2.5 rounded-xl cursor-pointer">
                <div className="flex flex-col">
                  <span className="text-[9.5px] text-white font-extrabold uppercase">Set as Default</span>
                  <span className="text-[7.5px] text-slate-550">Preferred cashier print buffer</span>
                </div>
                <input
                  type="checkbox"
                  checked={setupIsDefault}
                  onChange={(e) => setSetupIsDefault(e.target.checked)}
                  className="w-4 h-4 text-amber-500 rounded focus:ring-amber-500 bg-slate-900 border-slate-800 border cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[10px] font-black uppercase tracking-wider pt-2">
              <button
                onClick={() => setSetupOverlayDevice(null)}
                className="py-2.5 rounded-xl bg-slate-955 border border-slate-800 text-slate-355 hover:text-white transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveSetup}
                className="py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-955 transition cursor-pointer shadow-lg shadow-emerald-500/5"
              >
                Save & Connect
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
