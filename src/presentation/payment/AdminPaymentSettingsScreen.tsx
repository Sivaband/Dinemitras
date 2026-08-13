/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { PaymentSettingsRepository } from '../../data/payment/PaymentSettingsRepository';
import { UpiAccountRepository } from '../../data/payment/UpiAccountRepository';
import { PaymentManager } from '../../application/payment/PaymentManager';
import { PaymentSettings, UpiAccount } from '../../domain/payment/models';
import {
  CreditCard,
  QrCode,
  DollarSign,
  Receipt,
  Save,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';

interface AdminPaymentSettingsScreenProps {
  restaurantId: string;
  userRole: string;
}

export const AdminPaymentSettingsScreen: React.FC<AdminPaymentSettingsScreenProps> = ({
  restaurantId,
  userRole,
}) => {
  const settingsRepo = useMemo(() => new PaymentSettingsRepository(), []);
  const upiRepo = useMemo(() => new UpiAccountRepository(), []);
  const paymentManager = useMemo(() => new PaymentManager(settingsRepo, upiRepo), [settingsRepo, upiRepo]);

  // Settings State
  const [billsEnabled, setBillsEnabled] = useState(true);
  const [cashEnabled, setCashEnabled] = useState(true);
  const [cardEnabled, setCardEnabled] = useState(true);
  const [upiPaymentEnabled, setUpiPaymentEnabled] = useState(true);
  const [qrPaymentEnabled, setQrPaymentEnabled] = useState(true);
  const [dynamicAmountQrEnabled, setDynamicAmountQrEnabled] = useState(true);
  const [showUpiId, setShowUpiId] = useState(true);
  const [showRestaurantName, setShowRestaurantName] = useState(true);

  // UPI Account State
  const [upiId, setUpiId] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [accountRecord, setAccountRecord] = useState<UpiAccount | null>(null);

  // Status Alerts
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load configured settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const config = await paymentManager.getSettings(restaurantId);
        setBillsEnabled(config.billsEnabled);
        setCashEnabled(config.cashEnabled);
        setCardEnabled(config.cardEnabled);
        setUpiPaymentEnabled(config.upiPaymentEnabled);
        setQrPaymentEnabled(config.qrPaymentEnabled);
        setDynamicAmountQrEnabled(config.dynamicAmountQrEnabled);
        setShowUpiId(config.showUpiId);
        setShowRestaurantName(config.showRestaurantName);

        const upiAccounts = await paymentManager.getUpiAccounts(restaurantId);
        if (upiAccounts.length > 0) {
          const main = upiAccounts.find((a) => a.isDefault) || upiAccounts[0];
          setUpiId(main.upiId);
          setBusinessName(main.businessName);
          setAccountRecord(main);
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Failed to load payment settings.');
      }
    };
    loadSettings();
  }, [restaurantId, paymentManager]);

  const handleSave = async () => {
    setErrorMessage(null);
    setSaveSuccess(false);

    try {
      // 1. Validate UPI Account if UPI QR enabled
      if (upiPaymentEnabled || qrPaymentEnabled) {
        if (!upiId.includes('@')) {
          setErrorMessage('Invalid UPI merchant account format. It must contain the "@" symbol.');
          return;
        }
      }

      // 2. Save UPI Account
      const upiAcc: UpiAccount = {
        id: accountRecord?.id || `upi_${Date.now()}`,
        restaurantId,
        upiId: upiId || 'dinemitras@ybl',
        businessName: businessName || 'DineMitras POS',
        isDefault: true,
        enabled: true,
        createdAt: accountRecord?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await paymentManager.saveUpiAccount(restaurantId, upiAcc, userRole);
      setAccountRecord(upiAcc);

      // 3. Save Payment Settings
      const config: PaymentSettings = {
        restaurantId,
        billsEnabled,
        cashEnabled,
        cardEnabled,
        upiPaymentEnabled,
        qrPaymentEnabled,
        dynamicAmountQrEnabled,
        showUpiId,
        showRestaurantName,
        updatedAt: new Date().toISOString(),
      };
      await paymentManager.saveSettings(restaurantId, config, userRole);

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save payment settings.');
    }
  };

  return (
    <div className="bg-[#11131e]/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6 max-w-4xl mx-auto backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-slate-800/60 pb-3 select-none">
        <div className="flex items-center gap-2">
          <QrCode className="w-5 h-5 text-indigo-400 animate-pulse" />
          <div>
            <h4 className="text-xs font-black text-white uppercase tracking-wider">Checkout Payment Settings</h4>
            <p className="text-[10px] text-slate-500 font-mono">Configure cashier options and dynamic UPI QR settings</p>
          </div>
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-xl text-[9px] font-black uppercase text-emerald-400 font-mono animate-bounce">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Saved Persistent Config</span>
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="bg-rose-950/10 border border-rose-900/40 text-rose-450 p-3.5 rounded-xl flex items-center gap-2.5 text-xs">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* LEFT COLUMN: UPI Config & Billing options */}
        <div className="space-y-6">
          {/* Section 1: UPI Merchant Configuration */}
          <div className="bg-slate-955 border border-slate-855 rounded-2xl p-4.5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] font-mono font-bold text-slate-400 uppercase tracking-wider block">1. UPI Merchant Credentials</span>
              <input
                type="checkbox"
                checked={upiPaymentEnabled}
                onChange={(e) => setUpiPaymentEnabled(e.target.checked)}
                className="w-4 h-4 text-amber-500 rounded focus:ring-amber-500 bg-slate-900 border-slate-800 border cursor-pointer"
              />
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="text-[9px] text-slate-455 font-bold uppercase block mb-1">Merchant UPI ID</label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. restaurant@upi"
                  disabled={!upiPaymentEnabled}
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500 font-mono disabled:opacity-40 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="text-[9px] text-slate-455 font-bold uppercase block mb-1">Business / Restaurant Name</label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. ABC Restaurant"
                  disabled={!upiPaymentEnabled}
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-500 font-sans disabled:opacity-40 disabled:cursor-not-allowed"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Billing Options */}
          <div className="bg-slate-955 border border-slate-855 rounded-2xl p-4.5 space-y-3">
            <span className="text-[9.5px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-1">2. Settle Billing Methods</span>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[10px]">
              <div className="flex items-center justify-between bg-slate-950/40 p-2.5 rounded-xl border border-slate-850/60">
                <span className="font-extrabold text-white uppercase flex items-center gap-1.5"><Receipt className="w-3.5 h-3.5 text-indigo-400" /> Bills Settle</span>
                <input
                  type="checkbox"
                  checked={billsEnabled}
                  onChange={(e) => setBillsEnabled(e.target.checked)}
                  className="w-3.5 h-3.5 text-amber-500 rounded bg-slate-900 border-slate-800 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between bg-slate-955 p-2.5 rounded-xl border border-slate-850/60">
                <span className="font-extrabold text-white uppercase flex items-center gap-1.5"><DollarSign className="w-3.5 h-3.5 text-emerald-400" /> Cash Collect</span>
                <input
                  type="checkbox"
                  checked={cashEnabled}
                  onChange={(e) => setCashEnabled(e.target.checked)}
                  className="w-3.5 h-3.5 text-amber-500 rounded bg-slate-900 border-slate-800 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between bg-slate-955 p-2.5 rounded-xl border border-slate-850/60">
                <span className="font-extrabold text-white uppercase flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5 text-sky-400" /> Credit Card</span>
                <input
                  type="checkbox"
                  checked={cardEnabled}
                  onChange={(e) => setCardEnabled(e.target.checked)}
                  className="w-3.5 h-3.5 text-amber-500 rounded bg-slate-900 border-slate-800 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: QR options */}
        <div className="space-y-6">
          <div className="bg-slate-955 border border-slate-855 rounded-2xl p-4.5 space-y-4">
            <span className="text-[9.5px] font-mono font-bold text-slate-400 uppercase tracking-wider block">3. QR Code Configuration</span>

            <div className="space-y-3.5 text-[10px]">
              <div className="flex items-center justify-between bg-slate-950/40 p-2.5 rounded-xl border border-slate-850/60">
                <div className="flex flex-col">
                  <span className="font-extrabold text-white uppercase">Enable QR Payments</span>
                  <span className="text-[7.5px] text-slate-500">Show dynamic scanner option</span>
                </div>
                <input
                  type="checkbox"
                  checked={qrPaymentEnabled}
                  onChange={(e) => setQrPaymentEnabled(e.target.checked)}
                  className="w-4 h-4 text-amber-500 rounded bg-slate-900 border-slate-800 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between bg-slate-950/40 p-2.5 rounded-xl border border-slate-850/60">
                <div className="flex flex-col">
                  <span className="font-extrabold text-white uppercase">Dynamic Amount QR</span>
                  <span className="text-[7.5px] text-slate-500">Encode authoritative total into code</span>
                </div>
                <input
                  type="checkbox"
                  checked={dynamicAmountQrEnabled}
                  disabled={!qrPaymentEnabled}
                  onChange={(e) => setDynamicAmountQrEnabled(e.target.checked)}
                  className="w-4 h-4 text-amber-500 rounded bg-slate-900 border-slate-800 cursor-pointer disabled:opacity-40"
                />
              </div>

              <div className="flex items-center justify-between bg-slate-955 p-2.5 rounded-xl border border-slate-850/60">
                <div className="flex flex-col">
                  <span className="font-extrabold text-white uppercase">Show Merchant UPI ID</span>
                  <span className="text-[7.5px] text-slate-500">Render address text beneath card</span>
                </div>
                <input
                  type="checkbox"
                  checked={showUpiId}
                  disabled={!qrPaymentEnabled}
                  onChange={(e) => setShowUpiId(e.target.checked)}
                  className="w-4 h-4 text-amber-500 rounded bg-slate-900 border-slate-800 cursor-pointer disabled:opacity-40"
                />
              </div>

              <div className="flex items-center justify-between bg-slate-955 p-2.5 rounded-xl border border-slate-850/60">
                <div className="flex flex-col">
                  <span className="font-extrabold text-white uppercase">Show Brand Name</span>
                  <span className="text-[7.5px] text-slate-500">Include store name in QR invoice metadata</span>
                </div>
                <input
                  type="checkbox"
                  checked={showRestaurantName}
                  disabled={!qrPaymentEnabled}
                  onChange={(e) => setShowRestaurantName(e.target.checked)}
                  className="w-4 h-4 text-amber-500 rounded bg-slate-900 border-slate-800 cursor-pointer disabled:opacity-40"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-850 pt-4 flex justify-end">
        <button
          onClick={handleSave}
          className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-955 hover:shadow-amber-500/5 hover:scale-[1.01] active:scale-95 transition flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-wider shadow cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Settings</span>
        </button>
      </div>
    </div>
  );
};
