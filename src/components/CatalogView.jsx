import React, { useMemo, useState } from 'react';
import {
  Search,
  MessageCircle,
  Plus,
  Minus,
  Pencil,
  Trash2,
  PlusCircle,
  X,
  CheckCircle2,
  Tag,
  ShoppingBag,
} from 'lucide-react';
import {
  CATALOG_CATEGORIES,
  CONDITION_GRADES,
  STORE_INFO,
  formatINR,
  buildStoreWhatsAppUrl,
} from '../services/storeService';
import { useDebouncedValue } from '../utils/useDebouncedValue';
import { StockBadge } from './StatusBadge';

export function CatalogView({
  catalog,
  onAdjustStock,
  onSaveItem,
  onDeleteItem,
}) {
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 175);
  const [editingItem, setEditingItem] = useState(null);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return catalog.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.compatibility.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [catalog, category, debouncedSearch]);

  const openNewModal = () => {
    setEditingItem({
      name: '',
      compatibility: '',
      category: 'Cases',
      price: '',
      stock: '1',
      condition: 'Brand New',
    });
  };

  return (
    <div className="space-y-3.5 animate-tab-enter">
      {/* Search + Category Filter Pills */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2563EB]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cases, chargers, phones..."
              className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-3 text-sm font-semibold text-[#0F172A] placeholder:font-normal placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={openNewModal}
            className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-800 active:scale-[0.97]"
          >
            <PlusCircle className="h-4 w-4 shrink-0" />
            <span>Add</span>
          </button>
        </div>

        <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
          {CATALOG_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[44px] shrink-0 rounded-xl border px-3 text-xs font-bold transition active:scale-[0.97] ${
                  active
                    ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm'
                    : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-blue-50'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty States */}
      {catalog.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#1D4ED8]">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h3 className="mt-3.5 text-lg font-extrabold text-[#0F172A]">
            No catalog items yet
          </h3>
          <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">
            Add cases, tempered glass, chargers, or used phones to track stock
            and share prices fast.
          </p>
          <button
            type="button"
            onClick={openNewModal}
            className="mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 active:scale-[0.98]"
          >
            <PlusCircle className="h-5 w-5 shrink-0" />
            <span>+ Add First Item</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-8 text-center shadow-sm">
          <ShoppingBag className="mx-auto h-9 w-9 text-slate-400" />
          <h3 className="mt-2.5 text-base font-extrabold text-[#0F172A]">
            No matching items
          </h3>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setSearch('');
            }}
            className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-4 text-xs font-bold text-[#1D4ED8]"
          >
            <X className="h-4 w-4" />
            <span>Clear Filters</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtered.map((item) => {
            const waMessage = `Hello from ${STORE_INFO.name}, ${STORE_INFO.location}!\nItem: *${item.name}*\nPrice: *${formatINR(item.price)}*\nCondition: ${item.condition}\n${item.compatibility ? `Details: ${item.compatibility}` : ''}`.trim();

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] ring-1 ring-blue-100">
                      <Tag className="h-3 w-3" />
                      <span>{item.category}</span>
                    </span>
                    <StockBadge stock={item.stock} />
                  </div>

                  <h3 className="mt-2 text-base font-extrabold text-[#0F172A]">
                    {item.name}
                  </h3>
                  {item.compatibility && (
                    <p className="mt-0.5 text-xs text-slate-500">
                      {item.compatibility}
                    </p>
                  )}

                  <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2">
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-slate-500">
                        Condition
                      </p>
                      <p className="text-xs font-bold text-[#0F172A]">
                        {item.condition}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-semibold uppercase text-slate-500">
                        Price
                      </p>
                      <p className="text-lg font-extrabold text-[#1D4ED8] tabular-nums">
                        {formatINR(item.price)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 space-y-1.5">
                  {/* Stock +/- */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onAdjustStock(item.id, -1)}
                      disabled={item.stock <= 0}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2 text-xs font-bold text-[#0F172A] transition hover:bg-slate-50 disabled:opacity-40 active:scale-[0.97]"
                    >
                      <Minus className="h-3.5 w-3.5 text-red-600" />
                      <span>Sold 1</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAdjustStock(item.id, 1)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2 text-xs font-bold text-[#0F172A] transition hover:bg-slate-50 active:scale-[0.97]"
                    >
                      <Plus className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Add 1</span>
                    </button>
                  </div>

                  {/* Edit & Delete */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingItem({
                          ...item,
                          price: String(item.price),
                          stock: String(item.stock),
                        })
                      }
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-2 text-xs font-bold text-[#1D4ED8] transition hover:bg-blue-100 active:scale-[0.97]"
                    >
                      <Pencil className="h-3.5 w-3.5 shrink-0" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-2 text-xs font-bold text-red-700 transition hover:bg-red-100 active:scale-[0.97]"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Delete</span>
                    </button>
                  </div>

                  <a
                    href={buildStoreWhatsAppUrl(waMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
                  >
                    <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>Share on WhatsApp</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Item Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 backdrop-blur-[2px] sm:items-center sm:p-4 animate-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Catalog Item"
          onClick={() => setEditingItem(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const ok = onSaveItem(editingItem);
              if (ok !== false) setEditingItem(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl pb-safe sm:rounded-2xl animate-sheet-up"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 sm:hidden" />

            <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
                  Catalog
                </p>
                <h3 className="text-lg font-extrabold text-[#0F172A]">
                  {editingItem.id ? 'Edit Item' : 'Add Catalog Item'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                aria-label="Close modal"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={editingItem.name}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, name: e.target.value })
                  }
                  placeholder="e.g., 11D Tempered Glass"
                  className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm font-bold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Compatibility / Notes
                </label>
                <input
                  type="text"
                  value={editingItem.compatibility}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      compatibility: e.target.value,
                    })
                  }
                  placeholder="e.g., iPhone 13 / 14 / 15"
                  className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm font-medium text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Category
                  </label>
                  <select
                    value={editingItem.category}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, category: e.target.value })
                    }
                    className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm font-bold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  >
                    {CATALOG_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Condition
                  </label>
                  <select
                    value={editingItem.condition}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        condition: e.target.value,
                      })
                    }
                    className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm font-bold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  >
                    {CONDITION_GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    required
                    value={editingItem.price}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, price: e.target.value })
                    }
                    placeholder="250"
                    className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-base font-extrabold text-[#0F172A] tabular-nums focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Stock Qty *
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    required
                    value={editingItem.stock}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, stock: e.target.value })
                    }
                    placeholder="10"
                    className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-base font-extrabold text-[#0F172A] tabular-nums focus:border-[#2563EB] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-700 active:scale-[0.98]"
              >
                <X className="h-4 w-4" />
                <span>Cancel</span>
              </button>
              <button
                type="submit"
                className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-sm font-bold text-white shadow-sm active:scale-[0.98]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Save Item</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
