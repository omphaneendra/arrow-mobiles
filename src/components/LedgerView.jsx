import React, { useMemo, useState } from 'react';
import {
  Search,
  IndianRupee,
  TrendingUp,
  AlertCircle,
  Wrench,
  MessageCircle,
  Receipt,
  Package,
  HardDrive,
  Settings,
  X,
} from 'lucide-react';
import {
  formatINR,
  formatDisplayDate,
  getBalanceDue,
  getJobProfit,
  isPendingUdhaar,
  buildWhatsAppJobUrl,
} from '../services/storeService';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import { StatusBadge, WarrantyBadge, UdhaarBadge } from './StatusBadge';

export function LedgerView({
  jobs,
  catalog,
  onOpenDetails,
  onOpenReceipt,
  onOpenCollect,
  onOpenSettings,
}) {
  const [lookup, setLookup] = useState('');
  const debouncedLookup = useDebouncedValue(lookup, 175);

  const metrics = useMemo(() => {
    let totalRevenue = 0;
    let totalCollected = 0;
    let totalProfit = 0;
    let pendingUdhaar = 0;
    let activeJobs = 0;
    let readyCount = 0;

    for (const job of jobs) {
      totalRevenue += Number(job.quote || 0);
      totalCollected += Number(job.advancePaid || 0);
      totalProfit += getJobProfit(job);
      pendingUdhaar += getBalanceDue(job);
      if (job.status !== 'Delivered') activeJobs += 1;
      if (job.status === 'Ready') readyCount += 1;
    }

    const stockValue = catalog.reduce(
      (sum, item) => sum + Number(item.price || 0) * Number(item.stock || 0),
      0
    );
    const lowStockItems = catalog.filter((i) => Number(i.stock || 0) <= 4);

    return {
      totalRevenue,
      totalCollected,
      totalProfit,
      pendingUdhaar,
      activeJobs,
      readyCount,
      stockValue,
      lowStockItems,
    };
  }, [jobs, catalog]);

  const udhaarJobs = useMemo(
    () => jobs.filter((job) => isPendingUdhaar(job)),
    [jobs]
  );

  const searchMatches = useMemo(() => {
    const q = debouncedLookup.trim().toLowerCase();
    if (!q) return [];
    return jobs.filter(
      (job) =>
        job.id.toLowerCase().includes(q) ||
        job.phone.includes(q) ||
        job.imei.includes(q) ||
        job.customerName.toLowerCase().includes(q) ||
        `${job.deviceBrand} ${job.deviceModel}`.toLowerCase().includes(q)
    );
  }, [jobs, debouncedLookup]);

  return (
    <div className="space-y-3.5 animate-tab-enter">
      {/* Repeat-Repair / IMEI Lookup */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
          IMEI / Repeat-Repair Lookup
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2563EB]" />
          <input
            type="search"
            value={lookup}
            onChange={(e) => setLookup(e.target.value)}
            placeholder="Search Job ID (AM-1001), phone, or IMEI..."
            className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-10 text-sm font-semibold text-[#0F172A] placeholder:font-normal placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
          {lookup && (
            <button
              type="button"
              onClick={() => setLookup('')}
              aria-label="Clear lookup"
              className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {debouncedLookup.trim() !== '' && (
          <div className="mt-3 space-y-2">
            <p className="text-xs font-bold text-slate-500">
              {searchMatches.length}{' '}
              {searchMatches.length === 1 ? 'record' : 'records'} found
            </p>
            {searchMatches.map((job) => {
              const bal = getBalanceDue(job);
              return (
                <div
                  key={job.id}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-extrabold text-[#1D4ED8] tabular-nums">
                        {job.id}
                      </span>
                      <StatusBadge status={job.status} />
                      <WarrantyBadge job={job} compact />
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {formatDisplayDate(job.promisedDate)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDetails(job)}
                    className="mt-1.5 block w-full text-left"
                  >
                    <p className="text-sm font-extrabold text-[#0F172A]">
                      {job.customerName} •{' '}
                      <span className="font-semibold text-slate-600 tabular-nums">
                        {job.phone}
                      </span>
                    </p>
                    <p className="text-xs font-medium text-slate-600">
                      {job.deviceBrand} {job.deviceModel}
                      {job.imei ? ` • IMEI: ${job.imei}` : ''}
                    </p>
                  </button>

                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(job)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-[#1D4ED8]"
                    >
                      <Receipt className="h-3.5 w-3.5" />
                      <span>Receipt</span>
                    </button>
                    {bal > 0 && (
                      <button
                        type="button"
                        onClick={() => onOpenCollect(job)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-red-600 px-3 text-xs font-bold text-white"
                      >
                        <IndianRupee className="h-3.5 w-3.5" />
                        <span>Collect {formatINR(bal)}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]">
            <IndianRupee className="h-4 w-4 shrink-0" />
            <span>Total Revenue</span>
          </div>
          <p className="mt-1.5 text-xl font-extrabold text-[#0F172A] tabular-nums">
            {formatINR(metrics.totalRevenue)}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums">
            Paid: {formatINR(metrics.totalCollected)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
            <TrendingUp className="h-4 w-4 shrink-0" />
            <span>Net Profit</span>
          </div>
          <p
            className={`mt-1.5 text-xl font-extrabold tabular-nums ${
              metrics.totalProfit < 0 ? 'text-red-700' : 'text-[#0F172A]'
            }`}
          >
            {formatINR(metrics.totalProfit)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Quote minus part cost
          </p>
        </div>

        <div className="rounded-2xl border border-red-200 bg-white p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-bold text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Pending Udhaar</span>
          </div>
          <p className="mt-1.5 text-xl font-extrabold text-red-700 tabular-nums">
            {formatINR(metrics.pendingUdhaar)}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-red-600">
            {udhaarJobs.length} due {udhaarJobs.length === 1 ? 'job' : 'jobs'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]">
            <Wrench className="h-4 w-4 shrink-0" />
            <span>Active Jobs</span>
          </div>
          <p className="mt-1.5 text-xl font-extrabold text-[#0F172A] tabular-nums">
            {metrics.activeJobs}
          </p>
          <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
            {metrics.readyCount} ready for pickup
          </p>
        </div>
      </div>

      {/* Pending Udhaar Balances */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div>
            <h3 className="text-sm font-extrabold text-[#0F172A]">
              Pending Customer Udhaar
            </h3>
            <p className="text-[11px] text-slate-500">
              Tap Collect when customer pays balance
            </p>
          </div>
          <UdhaarBadge label={`${udhaarJobs.length} Due`} />
        </div>

        {udhaarJobs.length === 0 ? (
          <p className="py-5 text-center text-xs font-bold text-emerald-700">
            Zero pending udhaar. All balances are clear.
          </p>
        ) : (
          <div className="mt-2.5 space-y-2.5">
            {udhaarJobs.map((job) => {
              const bal = getBalanceDue(job);
              return (
                <div
                  key={job.id}
                  className="rounded-xl border border-red-200 bg-red-50/40 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenDetails(job)}
                      className="min-w-0 text-left"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-extrabold text-[#1D4ED8] tabular-nums">
                          {job.id}
                        </span>
                        <StatusBadge status={job.status} />
                      </div>
                      <p className="mt-1 truncate text-sm font-extrabold text-[#0F172A]">
                        {job.customerName}
                      </p>
                      <p className="truncate text-xs text-slate-600">
                        {job.deviceBrand} {job.deviceModel} • {job.phone}
                      </p>
                    </button>
                    <div className="shrink-0 text-right">
                      <p className="text-[10px] font-bold uppercase text-red-700">
                        Due
                      </p>
                      <p className="text-base font-extrabold text-red-700 tabular-nums">
                        {formatINR(bal)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenCollect(job)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-3 text-xs font-bold text-white shadow-sm active:scale-[0.97]"
                    >
                      <IndianRupee className="h-3.5 w-3.5 shrink-0" />
                      <span>Collect</span>
                    </button>
                    <a
                      href={buildWhatsAppJobUrl(job)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white shadow-sm active:scale-[0.97]"
                    >
                      <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Stock Valuation & Alerts */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-[#1D4ED8]" />
            <div>
              <h3 className="text-sm font-extrabold text-[#0F172A]">
                Catalog Stock Value
              </h3>
              <p className="text-[11px] text-slate-500">
                {catalog.length} {catalog.length === 1 ? 'item' : 'items'} in
                inventory
              </p>
            </div>
          </div>
          <span className="text-base font-extrabold text-[#1D4ED8] tabular-nums">
            {formatINR(metrics.stockValue)}
          </span>
        </div>

        {metrics.lowStockItems.length === 0 ? (
          <p className="pt-3 text-xs text-slate-500">
            {catalog.length === 0
              ? 'Add catalog items to see stock value and low-stock alerts.'
              : 'All catalog items have healthy stock levels.'}
          </p>
        ) : (
          <div className="mt-2.5 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Low / Out of Stock ({metrics.lowStockItems.length})
            </p>
            {metrics.lowStockItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs"
              >
                <span className="truncate font-bold text-[#0F172A]">
                  {item.name}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    item.stock <= 0
                      ? 'bg-red-100 text-red-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {item.stock <= 0 ? 'Out' : `${item.stock} left`}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Local Storage / Backup Shortcut */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <HardDrive className="h-5 w-5 shrink-0 text-[#1D4ED8]" />
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-[#0F172A]">
                Offline Phone Storage Only
              </p>
              <p className="truncate text-[11px] text-slate-500">
                Export or restore JSON backup anytime
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 text-xs font-bold text-[#1D4ED8] hover:bg-blue-100 active:scale-[0.97]"
          >
            <Settings className="h-4 w-4" />
            <span>Backup</span>
          </button>
        </div>
      </section>
    </div>
  );
}
