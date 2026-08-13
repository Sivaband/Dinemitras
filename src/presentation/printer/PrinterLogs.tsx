/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { PrinterLog } from '../../domain/printer/models';
import { Trash2, AlertCircle, RefreshCw } from 'lucide-react';

interface PrinterLogsProps {
  logs: PrinterLog[];
  onClear: () => Promise<void>;
}

export const PrinterLogs: React.FC<PrinterLogsProps> = ({ logs, onClear }) => {
  const [showConfirm, setShowConfirm] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const handleClear = async () => {
    setIsClearing(true);
    try {
      await onClear();
      setShowConfirm(false);
    } catch (e) {
      console.error(e);
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="bg-[#11131e]/90 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4 relative overflow-hidden">
      <div className="flex justify-between items-center border-b border-slate-800/60 pb-3">
        <div>
          <h4 className="text-[11.5px] font-black text-white uppercase tracking-wider">Connection Logs & Diagnostics</h4>
          <p className="text-[8px] font-mono text-slate-500">Real-time status, print queues, and retry events audit trail</p>
        </div>

        <button
          onClick={() => setShowConfirm(true)}
          disabled={logs.length === 0}
          className={`p-2 rounded-xl border flex items-center gap-1.5 text-[9px] font-black uppercase transition cursor-pointer select-none ${
            logs.length > 0
              ? 'bg-slate-900 border-slate-800 text-rose-455 hover:bg-rose-500/10 active:scale-95 shadow'
              : 'bg-slate-950/20 border-slate-900 text-slate-700 cursor-not-allowed'
          }`}
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Logs</span>
        </button>
      </div>

      <div className="max-h-72 overflow-y-auto space-y-2 pr-1 select-text">
        {logs.length > 0 ? (
          logs.map((log) => {
            let badgeColor = 'bg-slate-800 border-slate-700 text-slate-400';
            let itemBg = 'bg-slate-955/20 border-slate-900/60';

            switch (log.status) {
              case 'success':
                badgeColor = 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400';
                itemBg = 'bg-emerald-950/5 border-emerald-950/10';
                break;
              case 'warning':
                badgeColor = 'bg-amber-500/10 border-amber-500/20 text-amber-450';
                itemBg = 'bg-amber-950/5 border-amber-950/10';
                break;
              case 'error':
                badgeColor = 'bg-rose-500/10 border-rose-500/20 text-rose-450';
                itemBg = 'bg-rose-950/5 border-rose-950/10';
                break;
              case 'info':
              default:
                badgeColor = 'bg-indigo-500/10 border-indigo-500/25 text-indigo-400';
                itemBg = 'bg-[#11131e]/50 border-slate-850/40';
                break;
            }

            return (
              <div
                key={log.id}
                className={`p-3 rounded-xl border text-[9.5px] font-mono flex flex-col md:flex-row md:items-center justify-between gap-2.5 transition ${itemBg}`}
              >
                <div className="flex items-start md:items-center gap-2.5">
                  <span className={`px-2 py-0.5 rounded border text-[7px] font-black uppercase inline-block ${badgeColor}`}>
                    {log.event}
                  </span>
                  <span className="text-slate-300 font-medium leading-relaxed">{log.message}</span>
                </div>

                <div className="flex items-center gap-2 self-end md:self-center text-[7.5px] text-slate-500">
                  {log.attempt !== undefined && (
                    <span className="text-amber-500/80 font-bold uppercase">
                      Attempt {log.attempt}
                    </span>
                  )}
                  <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-slate-955/20 border border-slate-900 border-dashed rounded-xl p-6 text-center select-none">
            <span className="text-[10px] font-bold text-slate-400 block font-mono">Spooler diagnostics history empty</span>
            <p className="text-[8.5px] text-slate-500 mt-1">Activities regarding device discovery and job prints will audit here.</p>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl w-full max-w-sm space-y-4 shadow-2xl relative animate-fade-in">
            <div className="space-y-2 text-center select-none">
              <AlertCircle className="w-9 h-9 text-rose-500 mx-auto animate-pulse" />
              <h3 className="text-sm font-black text-white uppercase tracking-wider">Flush Print Logs?</h3>
              <p className="text-[10.5px] text-slate-400 leading-normal font-medium">
                Are you sure you want to flush all diagnostics audit trails? This action is irreversible.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-[10px] font-black uppercase tracking-wider pt-2">
              <button
                onClick={() => setShowConfirm(false)}
                className="py-2.5 rounded-xl bg-slate-955 border border-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleClear}
                disabled={isClearing}
                className="py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-slate-955 transition flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-rose-500/5"
              >
                {isClearing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Clearing...</span>
                  </>
                ) : (
                  <span>Delete All</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
