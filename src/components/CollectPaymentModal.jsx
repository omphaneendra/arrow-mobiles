import React, { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { formatINR, getBalanceDue } from '../services/storeService';

export function CollectPaymentModal({ job, onClose, onConfirm }) {
  const balance = getBalanceDue(job);
  const [amount, setAmount] = useState(String(balance));
  const [mode, setMode] = useState(job?.paymentMode === 'Cash' ? 'Cash' : 'UPI');

  if (!job) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const numeric = Math.max(0, Number(amount || 0));
    if (numeric <= 0) return;
    onConfirm(job.id, numeric, mode);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 backdrop-blur-[2px] sm:items-center sm:p-4 animate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Collect balance for ${job.id}`}
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl pb-safe sm:rounded-2xl animate-sheet-up"
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              Collect Payment
            </p>
            <h2 className="mt-0.5 text-lg font-extrabold text-[#0F172A]">
              {job.id} • {job.customerName}
            </h2>
            <p className="text-xs font-medium text-slate-600">
              {job.deviceBrand} {job.deviceModel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment modal"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-center">
          <p className="text-[11px] font-bold uppercase tracking-wide text-red-700">
            Balance Due
          </p>
          <p className="mt-0.5 text-2xl font-extrabold text-red-700 tabular-nums">
            {formatINR(balance)}
          </p>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-bold text-slate-700">
            Amount Received (₹)
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              inputMode="numeric"
              min="1"
              max={balance}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-lg font-extrabold text-[#0F172A] tabular-nums focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setAmount(String(balance))}
              className="min-h-[48px] shrink-0 rounded-xl border border-blue-200 bg-blue-50 px-3.5 text-xs font-bold text-[#1D4ED8] hover:bg-blue-100 active:scale-[0.97]"
            >
              Full ₹
            </button>
          </div>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-bold text-slate-700">
            Payment Mode
          </label>
          <div className="grid grid-cols-2 gap-2">
            {['UPI', 'Cash'].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setMode(opt)}
                className={`min-h-[46px] rounded-xl border text-sm font-bold transition active:scale-[0.97] ${
                  mode === opt
                    ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-blue-50'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-700 active:scale-[0.98]"
          >
            <X className="h-4 w-4 shrink-0" />
            <span>Cancel</span>
          </button>

          <button
            type="submit"
            className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-sm font-bold text-white shadow-sm hover:bg-blue-800 active:scale-[0.98]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Save Payment</span>
          </button>
        </div>
      </form>
    </div>
  );
}
