import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Copy,
  Check,
  MessageCircle,
  Printer,
} from 'lucide-react';
import {
  STORE_INFO,
  formatINR,
  formatDisplayDate,
  getBalanceDue,
  getWarrantyInfo,
  buildJobReceiptText,
  buildWhatsAppJobUrl,
} from '../services/storeService';
import { StatusBadge, WarrantyBadge } from './StatusBadge';

export function ReceiptModal({ job, onClose, onToast }) {
  const [copied, setCopied] = useState(false);

  if (!job) return null;

  const balance = getBalanceDue(job);
  const warranty = getWarrantyInfo(job);
  const receiptText = buildJobReceiptText(job);

  // Offline-readable QR payload (no dead /track/ web links)
  const offlineQrText = [
    `${STORE_INFO.name}, ${STORE_INFO.location}`,
    `Job: ${job.id}`,
    `Phone: ${job.deviceBrand} ${job.deviceModel}`,
    `Status: ${job.status}`,
    `Quote: ${formatINR(job.quote)} | Paid: ${formatINR(job.advancePaid)} | Due: ${formatINR(balance)}`,
    `Warranty: ${warranty.whatsappText}`,
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(receiptText);
      setCopied(true);
      onToast?.('Receipt copied');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = receiptText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
        onToast?.('Receipt copied');
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        onToast?.('Could not copy receipt', 'error');
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 backdrop-blur-[2px] sm:items-center sm:p-4 animate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Receipt for ${job.id}`}
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl pb-safe sm:rounded-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              Repair Receipt Slip
            </p>
            <h2 className="text-xl font-extrabold text-[#0F172A]">
              {STORE_INFO.name}
            </h2>
            <p className="text-xs font-medium text-slate-600">
              {STORE_INFO.location}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <StatusBadge status={job.status} />
            <span className="text-sm font-extrabold text-[#1D4ED8] tabular-nums">
              {job.id}
            </span>
          </div>
        </div>

        {/* Receipt Details */}
        <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-sm">
          <div className="flex justify-between gap-2">
            <span className="font-medium text-slate-500">Customer</span>
            <span className="font-bold text-[#0F172A]">{job.customerName}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-medium text-slate-500">Phone</span>
            <span className="text-right font-bold text-[#0F172A]">
              {job.deviceBrand} {job.deviceModel}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-medium text-slate-500">Issue</span>
            <span className="max-w-[60%] text-right font-semibold text-[#0F172A]">
              {job.fault}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="font-medium text-slate-500">Promised Date</span>
            <span className="font-bold text-[#0F172A]">
              {formatDisplayDate(job.promisedDate)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2">
            <span className="font-medium text-slate-500">Warranty</span>
            <WarrantyBadge job={job} info={warranty} />
          </div>
          {warranty.state === 'active' && warranty.expiryFormatted && (
            <p className="text-right text-xs font-semibold text-emerald-700">
              Valid till {warranty.expiryFormatted}
            </p>
          )}
          {warranty.state !== 'none' && warranty.terms && (
            <p className="text-right text-[11px] text-slate-500">
              Terms: {warranty.terms}
            </p>
          )}

          <div className="border-t border-slate-200 pt-2">
            <div className="flex justify-between gap-2">
              <span className="font-medium text-slate-500">Quote</span>
              <span className="font-bold text-[#0F172A] tabular-nums">
                {formatINR(job.quote)}
              </span>
            </div>
            <div className="mt-1 flex justify-between gap-2">
              <span className="font-medium text-slate-500">
                Advance ({job.paymentMode})
              </span>
              <span className="font-bold text-emerald-700 tabular-nums">
                {formatINR(job.advancePaid)}
              </span>
            </div>
            <div className="mt-1.5 flex justify-between gap-2 border-t border-dashed border-slate-300 pt-1.5 text-base">
              <span className="font-bold text-[#0F172A]">Balance Due</span>
              <span
                className={`font-extrabold tabular-nums ${
                  balance > 0 ? 'text-red-600' : 'text-emerald-700'
                }`}
              >
                {formatINR(balance)}
              </span>
            </div>
          </div>
        </div>

        {/* Compact Offline QR Summary */}
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
          <div className="shrink-0 rounded-lg bg-white p-1.5 ring-1 ring-slate-200">
            <QRCodeSVG
              value={offlineQrText}
              size={64}
              level="L"
              fgColor="#0F172A"
              bgColor="#FFFFFF"
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[#0F172A]">
              Offline Receipt Summary QR
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
              Stores Job ID, quote, balance, and warranty details directly in
              the code. No internet link needed.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="no-print mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <a
            href={buildWhatsAppJobUrl(job)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98] sm:col-span-2"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span>Send WhatsApp Receipt</span>
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 text-sm font-bold text-[#1D4ED8] transition hover:bg-blue-100 active:scale-[0.98]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 shrink-0" />
                <span>Copy Text</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-[#0F172A] transition hover:bg-slate-50 active:scale-[0.98]"
          >
            <Printer className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
            <span>Print Slip</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="no-print mt-2.5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98]"
        >
          <X className="h-4 w-4 shrink-0" />
          <span>Close</span>
        </button>
      </div>
    </div>
  );
}
