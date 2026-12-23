import React from 'react';
import { Wrench, PlusCircle, IndianRupee, ShoppingBag } from 'lucide-react';

export function BottomNav({ activeTab, onSelectTab, activeJobCount }) {
  const tabs = [
    {
      id: 'repairs',
      label: 'Repairs',
      Icon: Wrench,
      badge: activeJobCount > 0 ? activeJobCount : null,
    },
    {
      id: 'new-job',
      label: 'New Job',
      Icon: PlusCircle,
    },
    {
      id: 'ledger',
      label: 'Ledger',
      Icon: IndianRupee,
    },
    {
      id: 'catalog',
      label: 'Catalog',
      Icon: ShoppingBag,
    },
  ];

  return (
    <nav
      aria-label="Main navigation"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white shadow-[0_-2px_12px_rgba(15,23,42,0.06)] pb-safe"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-4 gap-1 px-2 pt-1.5">
        {tabs.map(({ id, label, Icon, badge }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-bold transition active:scale-[0.96] ${
                isActive
                  ? 'bg-blue-50 text-[#1D4ED8]'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-[#0F172A]'
              }`}
            >
              <div className="relative">
                <Icon
                  className={`h-5 w-5 ${isActive ? 'text-[#1D4ED8]' : 'text-slate-500'}`}
                  strokeWidth={isActive ? 2.4 : 2}
                />
                {badge !== null && badge !== undefined && (
                  <span
                    className={`absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold text-white tabular-nums ${
                      isActive ? 'bg-[#1D4ED8]' : 'bg-slate-600'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </div>
              <span>{label}</span>
              {isActive && (
                <span className="absolute bottom-0.5 h-0.5 w-7 rounded-full bg-[#1D4ED8]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
