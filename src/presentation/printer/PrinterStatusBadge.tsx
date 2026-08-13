/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PrinterHealth } from '../../domain/printer/models';

interface PrinterStatusBadgeProps {
  status: PrinterHealth;
}

export const PrinterStatusBadge: React.FC<PrinterStatusBadgeProps> = ({ status }) => {
  let dotColor = 'bg-slate-500';
  let textColor = 'text-slate-400';
  let label = status.toUpperCase();

  switch (status) {
    case PrinterHealth.connected:
    case PrinterHealth.ready:
      dotColor = 'bg-emerald-500 animate-pulse';
      textColor = 'text-emerald-450';
      label = 'Ready';
      break;
    case PrinterHealth.connecting:
      dotColor = 'bg-amber-500 animate-ping';
      textColor = 'text-amber-450';
      label = 'Connecting';
      break;
    case PrinterHealth.busy:
      dotColor = 'bg-indigo-500 animate-pulse';
      textColor = 'text-indigo-400';
      label = 'Busy';
      break;
    case PrinterHealth.error:
    case PrinterHealth.paperUnknown:
      dotColor = 'bg-rose-500 animate-bounce';
      textColor = 'text-rose-455';
      label = status === PrinterHealth.paperUnknown ? 'Paper Alert' : 'Error';
      break;
    case PrinterHealth.disconnected:
    default:
      dotColor = 'bg-slate-650';
      textColor = 'text-slate-455';
      label = 'Disconnected';
      break;
  }

  return (
    <div className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-slate-950/60 border border-slate-850">
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
      <span className={`text-[8.5px] font-mono font-black uppercase tracking-wider ${textColor}`}>
        {label}
      </span>
    </div>
  );
};
