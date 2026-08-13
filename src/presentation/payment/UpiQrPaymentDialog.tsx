/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, RefreshCw, X } from 'lucide-react';
import { formatIndianCurrency } from '../../types';

interface UpiQrPaymentDialogProps {
  orderId: string;
  amount: number;
  qrUri: string;
  upiId: string;
  showUpiId: boolean;
  businessName: string;
  onPaymentReceived: () => Promise<void>;
  onCancel: () => void;
}

export const UpiQrPaymentDialog: React.FC<UpiQrPaymentDialogProps> = ({
  orderId,
  amount,
  qrUri,
  upiId,
  showUpiId,
  businessName,
  onPaymentReceived,
  onCancel,
}) => {
  const [isConfirming, setIsConfirming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleConfirm = async () => {
    setIsConfirming(true);
    setErrorMessage(null);
    try {
      await onPaymentReceived();
    } catch (err: any) {
      setErrorMessage(err.message || 'Verification failed. Please try again.');
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl w-full max-w-sm space-y-4 shadow-2xl relative animate-fade-in text-center">
        <button
          onClick={onCancel}
          disabled={isConfirming}
          className="absolute top-4 right-4 text-slate-400 hover:text-white cursor-pointer disabled:opacity-40"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-1 select-none">
          <h3 className="text-xs font-black text-white uppercase tracking-wider">UPI Dynamic Payment</h3>
          <p className="text-[9.5px] font-mono text-slate-455">Order Ref: #{orderId.substring(0, 8)}</p>
        </div>

        {errorMessage && (
          <div className="bg-rose-950/15 border border-rose-900/40 text-rose-450 p-2.5 rounded-xl flex items-center gap-2 text-left text-[10px]">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex flex-col items-center justify-center bg-slate-955 border border-slate-855 rounded-2xl p-4.5 space-y-3">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-inner">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(qrUri)}`}
              alt="UPI QR"
              className="w-32 h-32 referrerPolicy='no-referrer'"
            />
          </div>

          <div className="space-y-0.5 select-text">
            <span className="text-[8px] text-slate-500 font-mono block uppercase">Total Settle Amount</span>
            <span className="text-sm font-black text-amber-400 font-sans tracking-wide">
              {formatIndianCurrency(amount, '₹')}
            </span>
          </div>

          {showUpiId && (
            <div className="text-[8px] font-mono text-slate-400 select-text border-t border-slate-800/60 pt-2 w-full">
              <span className="text-slate-550 block">UPI Account Address</span>
              <strong className="text-white block mt-0.5">{upiId}</strong>
              {businessName && <span className="text-slate-500 block text-[7.5px] mt-0.5">{businessName}</span>}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 text-[10px] font-black uppercase tracking-wider pt-2 select-none">
          <button
            onClick={onCancel}
            disabled={isConfirming}
            className="py-2.5 rounded-xl bg-slate-955 border border-slate-800 text-slate-355 hover:text-white transition cursor-pointer disabled:opacity-40"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={isConfirming}
            className="py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-955 transition flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-500/5 disabled:opacity-60"
          >
            {isConfirming ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Paid & Settle</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
