import React, { useState } from 'react';
import {
  X,
  Phone,
  MessageCircle,
  Pencil,
  Trash2,
  Receipt,
  IndianRupee,
  Calendar,
  Check,
  Eye,
  EyeOff,
  ShieldCheck,
  ShieldAlert,
  ShieldOff,
  Clock,
} from 'lucide-react';
import {
  REPAIR_STAGES,
  formatINR,
  formatDisplayDate,
  getBalanceDue,
  getJobProfit,
  getWarrantyInfo,
  buildWhatsAppJobUrl,
} from '../services/storeService';
import { StatusBadge, WarrantyBadge } from './StatusBadge';

export function JobDetailsSheet({
  job,
  onClose,
  onAdvanceStatus,
  onOpenReceipt,
  onOpenCollect,
  onEdit,
  onDelete,
}) {
  // Hidden by default so customers across the counter don't easily see margins
  const [showInternalCost, setShowInternalCost] = useState(false);

  if (!job) return null;

  const balance = getBalanceDue(job);
  const profit = getJobProfit(job);
  const warranty = getWarrantyInfo(job);
  const currentStageIdx = REPAIR_STAGES.indexOf(job.status);

  const WarrantyIcon =
    warranty.state === 'active'
      ? ShieldCheck
      : warranty.state === 'expired'
      ? ShieldAlert
      : warranty.state === 'pending'
      ? Clock
      : ShieldOff;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 backdrop-blur-[2px] sm:items-center sm:p-4 animate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Details for ${job.id}`}
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl pb-safe sm:rounded-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Handle (mobile) */}
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-sm font-extrabold text-[#1D4ED8] ring-1 ring-blue-100 tabular-nums">
                {job.id}
              </span>
              <StatusBadge status={job.status} />
            </div>
            <h2 className="mt-2 truncate text-xl font-extrabold text-[#0F172A]">
              {job.customerName}
            </h2>
            <p className="text-sm font-semibold text-slate-600">
              {job.deviceBrand} {job.deviceModel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 active:scale-[0.96]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Contact & Device Info */}
        <div className="mt-4 space-y-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">Mobile</span>
            <a
              href={`tel:+91${job.phone}`}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-white px-3 text-sm font-bold text-[#1D4ED8] ring-1 ring-blue-100 tabular-nums"
            >
              <Phone className="h-4 w-4 shrink-0" />
              <span>{job.phone}</span>
            </a>
          </div>

          {job.imei && (
            <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2">
              <span className="text-xs font-semibold text-slate-500">IMEI</span>
              <span className="text-xs font-extrabold text-[#0F172A] tabular-nums">
                {job.imei}
              </span>
            </div>
          )}

          <div className="border-t border-slate-200 pt-2">
            <p className="text-xs font-semibold text-slate-500">Reported Issue</p>
            <p className="mt-0.5 text-sm font-bold text-[#0F172A]">{job.fault}</p>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
              <Calendar className="h-4 w-4 text-[#2563EB]" />
              <span>Promised: {formatDisplayDate(job.promisedDate)}</span>
            </span>
            <span className="font-semibold text-slate-500">
              Mode: {job.paymentMode}
            </span>
          </div>

          {job.accessories && job.accessories.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-t border-slate-200 pt-2">
              {job.accessories.map((acc) => (
                <span
                  key={acc}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-[#0F172A] ring-1 ring-slate-200"
                >
                  <Check className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  <span>{acc}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Warranty Section */}
        <div
          className={`mt-3 rounded-xl border p-3.5 ${
            warranty.state === 'active'
              ? 'border-emerald-200 bg-emerald-50/60'
              : warranty.state === 'expired'
              ? 'border-amber-200 bg-amber-50/60'
              : warranty.state === 'pending'
              ? 'border-blue-200 bg-blue-50/60'
              : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
              <WarrantyIcon className="h-4 w-4 shrink-0" />
              <span>Warranty Status</span>
            </div>
            <WarrantyBadge job={job} info={warranty} />
          </div>
          <p className="mt-1.5 text-sm font-bold text-[#0F172A]">
            {warranty.detailText}
          </p>
          {warranty.deliveredFormatted && (
            <p className="mt-0.5 text-xs font-medium text-slate-600">
              Delivered on: {warranty.deliveredFormatted} • Duration:{' '}
              {warranty.label}
            </p>
          )}
          {warranty.state !== 'none' && warranty.terms && (
            <p className="mt-1 text-xs text-slate-600">
              Terms: {warranty.terms}
            </p>
          )}
        </div>

        {/* Customer Billing Summary */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 text-center">
            <p className="text-[11px] font-semibold text-slate-500">Quote</p>
            <p className="text-base font-extrabold text-[#0F172A] tabular-nums">
              {formatINR(job.quote)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 text-center">
            <p className="text-[11px] font-semibold text-slate-500">Paid</p>
            <p className="text-base font-extrabold text-emerald-700 tabular-nums">
              {formatINR(job.advancePaid)}
            </p>
          </div>
          <div
            className={`rounded-xl border p-2.5 text-center ${
              balance > 0
                ? 'border-red-200 bg-red-50'
                : 'border-emerald-200 bg-emerald-50/60'
            }`}
          >
            <p
              className={`text-[11px] font-semibold ${
                balance > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              Balance Due
            </p>
            <p
              className={`text-base font-extrabold tabular-nums ${
                balance > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {formatINR(balance)}
            </p>
          </div>
        </div>

        {/* Internal Spare-Part Cost & Profit (toggleable eye for counter privacy) */}
        <div className="mt-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
          <button
            type="button"
            onClick={() => setShowInternalCost((prev) => !prev)}
            className="flex min-h-[40px] w-full items-center justify-between gap-2 text-left"
          >
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Internal Cost & Profit
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-[#1D4ED8] ring-1 ring-slate-200">
              {showInternalCost ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Hide</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Show</span>
                </>
              )}
            </span>
          </button>

          {showInternalCost && (
            <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-slate-200 pt-2.5">
              <div className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200">
                <p className="text-[11px] font-semibold text-slate-500">
                  Spare-Part Cost
                </p>
                <p className="text-base font-extrabold text-[#0F172A] tabular-nums">
                  {formatINR(job.sparePartCost)}
                </p>
              </div>
              <div className="rounded-lg bg-blue-50 p-2.5 ring-1 ring-blue-100">
                <p className="text-[11px] font-semibold text-[#1D4ED8]">
                  Net Profit
                </p>
                <p
                  className={`text-base font-extrabold tabular-nums ${
                    profit < 0 ? 'text-red-700' : 'text-[#0F172A]'
                  }`}
                >
                  {formatINR(profit)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Intake Photo */}
        {job.photoDataUrl && (
          <div className="mt-3">
            <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              Intake Photo
            </p>
            <img
              src={job.photoDataUrl}
              alt={`${job.deviceModel} intake`}
              className="max-h-60 w-full rounded-xl border border-slate-200 object-cover"
            />
          </div>
        )}

        {/* Tap Stage Selector */}
        <div className="mt-4">
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            Update Status
          </p>
          <div className="grid grid-cols-5 gap-1.5">
            {REPAIR_STAGES.map((stage, idx) => {
              const isDone = idx <= currentStageIdx;
              const isCurrent = stage === job.status;
              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() => onAdvanceStatus(job.id, stage)}
                  className={`min-h-[46px] rounded-xl border px-1 py-1 text-[10px] font-bold leading-tight transition active:scale-[0.96] ${
                    isCurrent
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm'
                      : isDone
                      ? 'border-blue-200 bg-blue-50 text-[#1D4ED8]'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {stage}
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {balance > 0 && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCollect(job);
              }}
              className="col-span-2 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-bold text-white shadow-sm transition hover:bg-red-700 active:scale-[0.98]"
            >
              <IndianRupee className="h-4 w-4 shrink-0" />
              <span>Collect Balance {formatINR(balance)}</span>
            </button>
          )}

          <a
            href={buildWhatsAppJobUrl(job)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenReceipt(job);
            }}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 text-sm font-bold text-[#1D4ED8] transition hover:bg-blue-100 active:scale-[0.98]"
          >
            <Receipt className="h-4 w-4 shrink-0" />
            <span>Receipt</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(job);
            }}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-[#0F172A] transition hover:bg-slate-50 active:scale-[0.98]"
          >
            <Pencil className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => onDelete(job)}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 text-sm font-bold text-red-700 transition hover:bg-red-100 active:scale-[0.98]"
          >
            <Trash2 className="h-4 w-4 shrink-0" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </div>
  );
}
