import React from 'react';
import { AlertTriangle, X, Trash2, CheckCircle2 } from 'lucide-react';

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  const isDanger = variant === 'danger';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-[2px] animate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isDanger
                ? 'bg-red-50 text-red-600 ring-1 ring-red-100'
                : 'bg-blue-50 text-[#1D4ED8] ring-1 ring-blue-100'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3
              id="confirm-modal-title"
              className="text-base font-extrabold text-[#0F172A]"
            >
              {title}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              {message}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98]"
          >
            <X className="h-4 w-4 shrink-0" />
            <span>{cancelLabel}</span>
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold text-white shadow-sm transition active:scale-[0.98] ${
              isDanger
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-[#1D4ED8] hover:bg-blue-800'
            }`}
          >
            {isDanger ? (
              <Trash2 className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
