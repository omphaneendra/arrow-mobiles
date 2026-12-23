import React, { useMemo, useState } from 'react';
import {
  Search,
  Phone,
  MessageCircle,
  ArrowRight,
  Smartphone,
  PlusCircle,
  Pencil,
  Trash2,
  X,
  IndianRupee,
  ChevronRight,
} from 'lucide-react';
import {
  REPAIR_STAGES,
  formatINR,
  getBalanceDue,
  getWarrantyInfo,
  isPendingUdhaar,
  buildWhatsAppJobUrl,
} from '../services/storeService';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import { StatusBadge, WarrantyBadge } from './StatusBadge';

const FILTER_OPTIONS = [
  'All',
  'Active',
  'Ready',
  'Delivered',
  'Pending Udhaar',
  'In Warranty',
  'No Warranty',
];

export function RepairsList({
  jobs,
  onAdvanceStatus,
  onOpenDetails,
  onOpenCollect,
  onEditJob,
  onDeleteJob,
  onNewJobClick,
}) {
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 175);

  const enrichedJobs = useMemo(
    () =>
      jobs.map((job) => ({
        job,
        balance: getBalanceDue(job),
        warranty: getWarrantyInfo(job),
      })),
    [jobs]
  );

  const filterCounts = useMemo(() => {
    let active = 0;
    let ready = 0;
    let delivered = 0;
    let udhaar = 0;
    let inWarranty = 0;
    let noWarranty = 0;

    for (const item of enrichedJobs) {
      if (item.job.status !== 'Delivered') active += 1;
      if (item.job.status === 'Ready') ready += 1;
      if (item.job.status === 'Delivered') delivered += 1;
      if (item.balance > 0) udhaar += 1;
      if (item.warranty.state === 'active' || item.warranty.state === 'pending') {
        inWarranty += 1;
      }
      if (item.warranty.state === 'none') noWarranty += 1;
    }

    return {
      All: enrichedJobs.length,
      Active: active,
      Ready: ready,
      Delivered: delivered,
      'Pending Udhaar': udhaar,
      'In Warranty': inWarranty,
      'No Warranty': noWarranty,
    };
  }, [enrichedJobs]);

  const filteredItems = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return enrichedJobs.filter(({ job, warranty }) => {
      if (filter === 'Active' && job.status === 'Delivered') return false;
      if (filter === 'Ready' && job.status !== 'Ready') return false;
      if (filter === 'Delivered' && job.status !== 'Delivered') return false;
      if (filter === 'Pending Udhaar' && !isPendingUdhaar(job)) return false;
      if (
        filter === 'In Warranty' &&
        warranty.state !== 'active' &&
        warranty.state !== 'pending'
      ) {
        return false;
      }
      if (filter === 'No Warranty' && warranty.state !== 'none') return false;

      if (!q) return true;
      return (
        job.id.toLowerCase().includes(q) ||
        job.customerName.toLowerCase().includes(q) ||
        job.phone.includes(q) ||
        job.imei.includes(q) ||
        `${job.deviceBrand} ${job.deviceModel}`.toLowerCase().includes(q) ||
        job.fault.toLowerCase().includes(q)
      );
    });
  }, [enrichedJobs, filter, debouncedQuery]);

  const hasFiltersActive = filter !== 'All' || query.trim() !== '';

  return (
    <div className="space-y-3.5 animate-tab-enter">
      {/* Search & Filter Chips */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2563EB]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Job ID, name, mobile, or IMEI..."
            className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-10 text-sm font-semibold text-[#0F172A] placeholder:font-normal placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt;
            const count = filterCounts[opt] || 0;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setFilter(opt)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition active:scale-[0.97] ${
                  active
                    ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm'
                    : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-blue-50 hover:text-[#1D4ED8]'
                }`}
              >
                <span>{opt}</span>
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-white text-slate-600 ring-1 ring-slate-200'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty States */}
      {jobs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#1D4ED8]">
            <Smartphone className="h-7 w-7" />
          </div>
          <h3 className="mt-3.5 text-lg font-extrabold text-[#0F172A]">
            No repair jobs yet
          </h3>
          <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">
            Add your first customer repair job to track status, warranty, and
            payments offline on this phone.
          </p>
          <button
            type="button"
            onClick={onNewJobClick}
            className="mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 active:scale-[0.98]"
          >
            <PlusCircle className="h-5 w-5 shrink-0" />
            <span>+ Add First Job</span>
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-8 text-center shadow-sm">
          <Smartphone className="mx-auto h-9 w-9 text-slate-400" />
          <h3 className="mt-2.5 text-base font-extrabold text-[#0F172A]">
            No matching repair jobs
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing your search or switching filter tabs.
          </p>
          {hasFiltersActive && (
            <button
              type="button"
              onClick={() => {
                setFilter('All');
                setQuery('');
              }}
              className="mt-4 inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-5 text-sm font-bold text-[#1D4ED8] hover:bg-blue-100 active:scale-[0.98]"
            >
              <X className="h-4 w-4" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map(({ job, balance, warranty }) => {
            const currentStageIdx = REPAIR_STAGES.indexOf(job.status);
            const nextStage =
              currentStageIdx >= 0 && currentStageIdx < REPAIR_STAGES.length - 1
                ? REPAIR_STAGES[currentStageIdx + 1]
                : null;

            return (
              <article
                key={job.id}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-blue-200"
              >
                {/* Top Row: Job ID + Status + Warranty */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-extrabold text-[#1D4ED8] ring-1 ring-blue-100 tabular-nums">
                    {job.id}
                  </span>
                  <StatusBadge status={job.status} />
                  <WarrantyBadge job={job} info={warranty} compact />
                </div>

                {/* Middle: Tap to open full Job Details sheet */}
                <button
                  type="button"
                  onClick={() => onOpenDetails(job)}
                  className="mt-2.5 flex w-full items-start justify-between gap-3 rounded-xl bg-[#F8FAFC] p-3 text-left transition hover:bg-blue-50/50 active:scale-[0.99]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <h3 className="truncate text-base font-extrabold text-[#0F172A]">
                        {job.customerName}
                      </h3>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </div>
                    <p className="truncate text-sm font-semibold text-slate-700">
                      {job.deviceBrand} {job.deviceModel}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {job.fault}
                    </p>
                  </div>

                  {/* Highlighted Balance Due */}
                  <div
                    className={`shrink-0 rounded-xl border px-3 py-2 text-right ${
                      balance > 0
                        ? 'border-red-200 bg-red-50'
                        : 'border-emerald-200 bg-emerald-50'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-bold uppercase tracking-wide ${
                        balance > 0 ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {balance > 0 ? 'Balance Due' : 'Paid Full'}
                    </p>
                    <p
                      className={`text-base font-extrabold tabular-nums ${
                        balance > 0 ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {balance > 0 ? formatINR(balance) : formatINR(job.quote)}
                    </p>
                  </div>
                </button>

                {/* Mobile tap-to-call & compact quote summary */}
                <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
                  <a
                    href={`tel:+91${job.phone}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-[#1D4ED8] transition hover:bg-blue-50 active:scale-[0.98]"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    <span className="tabular-nums">{job.phone}</span>
                  </a>

                  <div className="text-right text-[11px] font-semibold text-slate-500 tabular-nums">
                    Quote {formatINR(job.quote)} • Paid{' '}
                    <span className="text-emerald-700">
                      {formatINR(job.advancePaid)}
                    </span>
                  </div>
                </div>

                {/* Bottom Quick Actions: Next Status, WhatsApp, Edit, Delete */}
                <div className="mt-2.5 grid grid-cols-4 gap-1.5 border-t border-slate-100 pt-2.5">
                  {nextStage ? (
                    <button
                      type="button"
                      onClick={() => onAdvanceStatus(job.id, nextStage)}
                      className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-800 active:scale-[0.97]"
                    >
                      <span className="truncate">{nextStage}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  ) : balance > 0 ? (
                    <button
                      type="button"
                      onClick={() => onOpenCollect(job)}
                      className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-red-600 px-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-red-700 active:scale-[0.97]"
                    >
                      <IndianRupee className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">Collect {formatINR(balance)}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenDetails(job)}
                      className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 active:scale-[0.97]"
                    >
                      <span>Delivered • View</span>
                    </button>
                  )}

                  <a
                    href={buildWhatsAppJobUrl(job)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.97]"
                  >
                    <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => onEditJob(job)}
                    className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-bold text-[#0F172A] transition hover:bg-slate-50 active:scale-[0.97]"
                  >
                    <Pencil className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteJob(job)}
                    className="col-span-2 inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-2.5 text-xs font-bold text-red-700 transition hover:bg-red-100 active:scale-[0.97]"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
