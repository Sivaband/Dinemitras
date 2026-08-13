/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PrinterSettings, PrinterHealth } from '../../domain/printer/models';
import { PrinterStatusBadge } from './PrinterStatusBadge';
import { Printer, Power, Play, FileText, ToggleLeft, ToggleRight } from 'lucide-react';

interface ConfiguredPrinterCardProps {
  settings: PrinterSettings;
  status: PrinterHealth;
  onTestPrint: (settings: PrinterSettings) => void;
  onDisconnect: (settings: PrinterSettings) => void;
  onToggleEnabled?: (settings: PrinterSettings) => void;
}

export const ConfiguredPrinterCard: React.FC<ConfiguredPrinterCardProps> = ({
  settings,
  status,
  onTestPrint,
  onDisconnect,
  onToggleEnabled,
}) => {
  return (
    <div className="bg-[#11131e]/90 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4 transition hover:border-slate-700 backdrop-blur-md">
      <div className="flex items-start justify-between border-b border-slate-800/60 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-500/10 border border-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-400">
            <Printer className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-[11.5px] font-black text-white uppercase tracking-wider">{settings.printerName}</h4>
              {settings.isDefault && (
                <span className="bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[7px] font-black uppercase px-1.5 py-0.5 rounded font-mono">
                  Default
                </span>
              )}
            </div>
            <span className="text-[8px] font-mono text-slate-500 block uppercase tracking-wide">
              Address: {settings.printerAddress} • Role: {settings.printerRole}
            </span>
          </div>
        </div>

        <PrinterStatusBadge status={status} />
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-[9px] font-mono text-slate-400">
        <div className="bg-slate-950/40 p-2 rounded-xl border border-slate-850">
          <span className="text-slate-550 block text-[7.5px] uppercase">Connection Type</span>
          <strong className="text-white uppercase font-extrabold">{settings.connectionType}</strong>
        </div>
        <div className="bg-slate-950/40 p-2 rounded-xl border border-slate-850">
          <span className="text-slate-550 block text-[7.5px] uppercase">Paper Width</span>
          <strong className="text-white font-extrabold">{settings.paperWidth}</strong>
        </div>
        <div className="bg-slate-950/40 p-2 rounded-xl border border-slate-850">
          <span className="text-slate-550 block text-[7.5px] uppercase">Auto Retry</span>
          <strong className="text-white font-extrabold">{settings.autoRetry ? 'ON' : 'OFF'}</strong>
        </div>
        <div className="bg-slate-950/40 p-2 rounded-xl border border-slate-850">
          <span className="text-slate-550 block text-[7.5px] uppercase">Retries / Delay</span>
          <strong className="text-white font-extrabold">{settings.retryAttempts} times / {settings.retryDelay}s</strong>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between border-t border-slate-800/40 pt-3 gap-2.5">
        <div className="flex items-center gap-1.5">
          {onToggleEnabled && (
            <button
              onClick={() => onToggleEnabled(settings)}
              className="flex items-center gap-1.5 text-slate-400 hover:text-white transition cursor-pointer text-[9.5px] font-bold uppercase"
            >
              {settings.enabled ? (
                <>
                  <ToggleRight className="w-5 h-5 text-emerald-500" />
                  <span>Enabled</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-5 h-5 text-slate-600" />
                  <span>Disabled</span>
                </>
              )}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-[9.5px] font-black uppercase tracking-wider">
          <button
            onClick={() => onTestPrint(settings)}
            disabled={status !== PrinterHealth.ready && status !== PrinterHealth.connected}
            className={`px-3 py-2 rounded-xl border flex items-center gap-1.5 transition cursor-pointer ${
              status === PrinterHealth.ready || status === PrinterHealth.connected
                ? 'bg-indigo-500/10 border-indigo-500/25 text-indigo-400 hover:bg-indigo-500/20 active:scale-95 shadow'
                : 'bg-slate-900 border-slate-850 text-slate-650 cursor-not-allowed'
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>Test Print</span>
          </button>

          <button
            onClick={() => onDisconnect(settings)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-rose-455 hover:bg-rose-500/10 transition cursor-pointer active:scale-95 shadow"
          >
            <Power className="w-3.5 h-3.5" />
            <span>Disconnect</span>
          </button>
        </div>
      </div>
    </div>
  );
};
