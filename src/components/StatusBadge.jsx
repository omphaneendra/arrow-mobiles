import React from 'react';
import {
  Inbox,
  SearchCheck,
  Wrench,
  CheckCircle2,
  PackageCheck,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  ShieldOff,
  Clock,
} from 'lucide-react';
import { getWarrantyInfo } from '../services/storeService';

const STATUS_STYLES = {
  Received: {
    pill: 'bg-blue-50 text-[#1D4ED8] border-blue-200',
    Icon: Inbox,
  },
  Diagnosing: {
    pill: 'bg-sky-50 text-sky-800 border-sky-200',
    Icon: SearchCheck,
  },
  Repairing: {
    pill: 'bg-amber-50 text-amber-800 border-amber-200',
    Icon: Wrench,
  },
  Ready: {
    pill: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: CheckCircle2,
  },
  Delivered: {
    pill: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: PackageCheck,
  },
};

export function StatusBadge({ status, size = 'sm' }) {
  const config = STATUS_STYLES[status] || STATUS_STYLES.Received;
  const Icon = config.Icon;
  const padding = size === 'lg' ? 'px-3 py-1.5 text-xs' : 'px-2.5 py-1 text-[11px]';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-bold tracking-tight whitespace-nowrap ${padding} ${config.pill}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}

export function WarrantyBadge({ job, info, compact = false }) {
  const warranty = info || getWarrantyInfo(job);

  if (warranty.state === 'active') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 whitespace-nowrap">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        <span>{warranty.badgeText}</span>
      </span>
    );
  }

  if (warranty.state === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50/70 px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        <span>
          {compact
            ? `Warranty: ${warranty.label} (on delivery)`
            : warranty.badgeText}
        </span>
      </span>
    );
  }

  if (warranty.state === 'expired') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 whitespace-nowrap">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
        <span>Warranty Expired</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 whitespace-nowrap">
      <ShieldOff className="h-3.5 w-3.5 shrink-0" />
      <span>No Warranty</span>
    </span>
  );
}

export function UdhaarBadge({ label = 'Due' }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 whitespace-nowrap">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </span>
  );
}

export function StockBadge({ stock }) {
  const qty = Number(stock || 0);
  if (qty <= 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 whitespace-nowrap">
        Out of Stock
      </span>
    );
  }
  if (qty <= 4) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 whitespace-nowrap">
        Low Stock ({qty})
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 whitespace-nowrap">
      In Stock ({qty})
    </span>
  );
}
