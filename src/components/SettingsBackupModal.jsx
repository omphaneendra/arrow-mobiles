import React, { useMemo, useRef, useState } from 'react';
import {
  X,
  Download,
  Copy,
  Upload,
  Trash2,
  HardDrive,
  Check,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';
import {
  estimateStorageUsageKB,
  storeService,
} from '../services/storeService';

export function SettingsBackupModal({
  open,
  jobsCount,
  catalogCount,
  onClose,
  onRestoreComplete,
  onClearAllData,
  onToast,
}) {
  const fileInputRef = useRef(null);
  const [pasteText, setPasteText] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [restoreError, setRestoreError] = useState('');
  const [pendingRestore, setPendingRestore] = useState(null);
  const [copied, setCopied] = useState(false);
  const [clearStep, setClearStep] = useState(0); // 0 = idle, 1 = first warning, 2 = final confirm

  const storageKB = useMemo(
    () => (open ? estimateStorageUsageKB() : 0),
    [open, jobsCount, catalogCount]
  );

  if (!open) return null;

  const resetAndClose = () => {
    setPasteText('');
    setShowPasteBox(false);
    setRestoreError('');
    setPendingRestore(null);
    setClearStep(0);
    onClose();
  };

  const handleDownloadBackup = () => {
    try {
      const json = storeService.exportBackupJson();
      const dateStr = new Date().toISOString().split('T')[0];
      const fileName = `arrow-mobiles-backup-${dateStr}.json`;
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onToast?.('Backup exported');
    } catch {
      onToast?.('Export failed — use Copy JSON instead', 'error');
    }
  };

  const handleCopyBackup = async () => {
    const json = storeService.exportBackupJson();
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      onToast?.('Backup copied to clipboard');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback textarea copy for older WebViews
      try {
        const ta = document.createElement('textarea');
        ta.value = json;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
        onToast?.('Backup copied to clipboard');
        window.setTimeout(() => setCopied(false), 2000);
      } catch {
        onToast?.('Could not copy backup', 'error');
      }
    }
  };

  const previewBackupText = (rawText) => {
    setRestoreError('');
    const result = storeService.validateAndParseBackup(rawText);
    if (!result.ok) {
      setRestoreError(result.error);
      setPendingRestore(null);
      return;
    }
    setPendingRestore({
      rawText,
      jobsCount: result.jobs.length,
      catalogCount: result.catalog.length,
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        previewBackupText(reader.result);
      }
    };
    reader.onerror = () => {
      setRestoreError('Could not read the selected file.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmRestore = () => {
    if (!pendingRestore) return;
    const res = storeService.restoreBackup(pendingRestore.rawText);
    if (!res.ok) {
      setRestoreError(res.error);
      return;
    }
    onRestoreComplete(res.jobs, res.catalog);
    setPendingRestore(null);
    setPasteText('');
    setShowPasteBox(false);
    resetAndClose();
  };

  const handleFinalClear = () => {
    onClearAllData();
    setClearStep(0);
    resetAndClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 backdrop-blur-[2px] sm:items-center sm:p-4 animate-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Settings and Backup"
      onClick={resetAndClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl pb-safe sm:rounded-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              Settings & Backup
            </p>
            <h2 className="text-lg font-extrabold text-[#0F172A]">
              Local Phone Storage
            </h2>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close settings"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 active:scale-[0.96]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Storage Summary */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#1D4ED8] shadow-sm ring-1 ring-blue-100">
              <HardDrive className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#0F172A]">
                Offline Only (This Phone)
              </p>
              <p className="text-xs text-slate-600">
                {jobsCount} {jobsCount === 1 ? 'job' : 'jobs'} • {catalogCount}{' '}
                {catalogCount === 1 ? 'item' : 'items'}
              </p>
            </div>
          </div>
          <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-extrabold text-[#1D4ED8] ring-1 ring-blue-100 tabular-nums">
            {storageKB} KB
          </span>
        </div>

        {/* Export Backup */}
        <section className="mt-4 rounded-xl border border-slate-200 bg-white p-3.5">
          <h3 className="text-sm font-extrabold text-[#0F172A]">
            1. Save a Backup (JSON)
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            Keep a copy before switching phones or clearing browser data.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-3 text-xs font-bold text-white shadow-sm transition hover:bg-blue-800 active:scale-[0.98]"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={handleCopyBackup}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 text-xs font-bold text-[#1D4ED8] transition hover:bg-blue-100 active:scale-[0.98]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 shrink-0" />
                  <span>Copy JSON</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Restore Backup */}
        <section className="mt-3 rounded-xl border border-slate-200 bg-white p-3.5">
          <h3 className="text-sm font-extrabold text-[#0F172A]">
            2. Restore from Backup
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            Replaces current phone data with your saved JSON backup.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json,text/plain"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setRestoreError('');
                fileInputRef.current?.click();
              }}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-[#0F172A] transition hover:bg-slate-100 active:scale-[0.98]"
            >
              <Upload className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
              <span>Choose File</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRestoreError('');
                setPendingRestore(null);
                setShowPasteBox((prev) => !prev);
              }}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-[#0F172A] transition hover:bg-slate-100 active:scale-[0.98]"
            >
              <Copy className="h-4 w-4 shrink-0 text-[#1D4ED8]" />
              <span>{showPasteBox ? 'Hide Paste' : 'Paste JSON'}</span>
            </button>
          </div>

          {showPasteBox && (
            <div className="mt-3 space-y-2">
              <textarea
                rows={4}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder='Paste backup JSON here (starts with { "app": "Arrow Mobiles"... )'
                className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] p-2.5 font-mono text-xs text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => previewBackupText(pasteText)}
                disabled={!pasteText.trim()}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#2563EB] px-4 text-xs font-bold text-white disabled:opacity-40"
              >
                Check Backup Data
              </button>
            </div>
          )}

          {restoreError && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{restoreError}</span>
            </div>
          )}

          {pendingRestore && (
            <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-3">
              <p className="text-xs font-extrabold text-[#1D4ED8]">
                Ready to restore backup
              </p>
              <p className="mt-0.5 text-xs text-slate-700">
                Found <b>{pendingRestore.jobsCount}</b> jobs and{' '}
                <b>{pendingRestore.catalogCount}</b> catalog items. This will
                replace your current data.
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPendingRestore(null)}
                  className="min-h-[44px] rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmRestore}
                  className="min-h-[44px] rounded-xl bg-[#1D4ED8] text-xs font-bold text-white"
                >
                  Restore Now
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Danger Zone: Double-confirmed Clear All Data */}
        <section className="mt-3 rounded-xl border border-red-200 bg-red-50/60 p-3.5">
          <div className="flex items-center gap-2 text-red-700">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <h3 className="text-sm font-extrabold">Clear All Data</h3>
          </div>
          <p className="mt-0.5 text-xs text-red-700/80">
            Permanently deletes all repair jobs and catalog items from this phone.
          </p>

          {clearStep === 0 && (
            <button
              type="button"
              onClick={() => setClearStep(1)}
              className="mt-3 inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl border border-red-300 bg-white px-4 text-xs font-bold text-red-700 transition hover:bg-red-50 active:scale-[0.98]"
            >
              <Trash2 className="h-4 w-4 shrink-0" />
              <span>Clear All Data</span>
            </button>
          )}

          {clearStep === 1 && (
            <div className="mt-3 rounded-xl border border-red-200 bg-white p-3">
              <p className="text-xs font-bold text-red-700">
                Step 1 of 2: Are you sure? Export a JSON backup first if you
                want to keep your records.
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setClearStep(0)}
                  className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setClearStep(2)}
                  className="min-h-[44px] rounded-xl bg-red-600 text-xs font-bold text-white"
                >
                  Continue
                </button>
              </div>
            </div>
          )}

          {clearStep === 2 && (
            <div className="mt-3 rounded-xl border-2 border-red-400 bg-white p-3">
              <p className="text-xs font-extrabold text-red-700">
                Step 2 of 2 (Final): Delete ALL {jobsCount} jobs and{' '}
                {catalogCount} catalog items forever?
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setClearStep(0)}
                  className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
                >
                  Keep Data
                </button>
                <button
                  type="button"
                  onClick={handleFinalClear}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-red-700 text-xs font-extrabold text-white active:scale-[0.98]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Yes, Erase All</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
