/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PrinterDevice, PrinterConnectionType } from '../../domain/printer/models';
import { ProbeResult } from '../../domain/printer/capabilities';
import { Bluetooth, Usb, AlertTriangle, ShieldCheck, HelpCircle } from 'lucide-react';

interface PrinterDeviceCardProps {
  device: PrinterDevice;
  probeResult: ProbeResult;
  onConnect: (device: PrinterDevice) => void;
  isConnecting: boolean;
}

export const PrinterDeviceCard: React.FC<PrinterDeviceCardProps> = ({
  device,
  probeResult,
  onConnect,
  isConnecting,
}) => {
  const isUsb = device.connectionType === PrinterConnectionType.usb;

  let probeLabel = 'Compatible';
  let probeBadgeStyle = 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400';
  let ProbeIcon = ShieldCheck;

  if (probeResult === ProbeResult.UNSUPPORTED) {
    probeLabel = 'Unsupported Device';
    probeBadgeStyle = 'bg-rose-500/10 border-rose-500/20 text-rose-450';
    ProbeIcon = AlertTriangle;
  } else if (probeResult === ProbeResult.UNKNOWN) {
    probeLabel = 'Unverified Model';
    probeBadgeStyle = 'bg-amber-500/10 border-amber-500/20 text-amber-400';
    ProbeIcon = HelpCircle;
  }

  return (
    <div className="bg-slate-955 border border-slate-855 rounded-xl p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow transition hover:border-slate-700">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-slate-900 border border-slate-850 rounded-xl flex items-center justify-center shadow-inner text-slate-400">
          {isUsb ? <Usb className="w-5 h-5" /> : <Bluetooth className="w-5 h-5 text-indigo-400" />}
        </div>

        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-black text-white leading-none">{device.name}</span>
            <div className={`px-1.5 py-0.5 rounded border text-[7.5px] font-black uppercase font-mono flex items-center gap-0.5 ${probeBadgeStyle}`}>
              <ProbeIcon className="w-2.5 h-2.5" />
              <span>{probeLabel}</span>
            </div>
          </div>
          <span className="text-[8.5px] font-mono text-slate-500 block">
            {isUsb
              ? `USB: V_${device.vendorId?.toString(16).toUpperCase()} P_${device.productId?.toString(16).toUpperCase()} (${device.address})`
              : `MAC: ${device.address}`}
          </span>
        </div>
      </div>

      <button
        onClick={() => onConnect(device)}
        disabled={isConnecting || probeResult === ProbeResult.UNSUPPORTED}
        className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all select-none border border-transparent shadow cursor-pointer ${
          probeResult === ProbeResult.UNSUPPORTED
            ? 'bg-slate-900 border-slate-850 text-slate-650 cursor-not-allowed'
            : isConnecting
            ? 'bg-slate-850 border-slate-750 text-slate-400 cursor-wait'
            : 'bg-emerald-500 hover:bg-emerald-600 text-slate-955 hover:shadow-emerald-500/5 hover:scale-[1.02] active:scale-95'
        }`}
      >
        {isConnecting ? 'Connecting...' : 'Connect'}
      </button>
    </div>
  );
};
