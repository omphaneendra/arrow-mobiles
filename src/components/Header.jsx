import React from 'react';
import { Smartphone, MapPin, Settings } from 'lucide-react';
import { STORE_INFO } from '../services/storeService';

export function Header({ onOpenSettings }) {
  return (
    <header className="sticky top-0 z-30 bg-[#1D4ED8] text-white shadow-sm pt-safe">
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
            <Smartphone className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-extrabold tracking-tight text-white">
              {STORE_INFO.name}
            </h1>
            <p className="flex items-center gap-1 truncate text-[11px] font-medium text-blue-100">
              <MapPin className="h-3 w-3 shrink-0" />
              <span>{STORE_INFO.location}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Settings and Backup"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25 transition hover:bg-white/25 active:scale-[0.95]"
        >
          <Settings className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
}
