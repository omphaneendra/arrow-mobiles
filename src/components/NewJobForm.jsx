import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import {
  Camera as CameraIcon,
  CheckCircle2,
  Trash2,
  Save,
  Calendar,
  AlertCircle,
  ShieldCheck,
  ShieldOff,
  X,
  User,
  Wrench,
  PackageCheck,
} from 'lucide-react';
import {
  ACCESSORY_CHIPS,
  PAYMENT_MODES,
  REPAIR_STAGES,
  WARRANTY_PRESETS,
  DEFAULT_WARRANTY_TERMS,
  formatINR,
  getNextJobId,
  getTodayIsoDate,
} from '../services/storeService';
import { compressImageDataUrl, getDataUrlSizeKB } from '../utils/imageUtils';

const POPULAR_BRANDS = [
  'Apple',
  'Samsung',
  'OnePlus',
  'Vivo',
  'Oppo',
  'Xiaomi',
  'Realme',
];

const COMMON_FAULTS = [
  'Broken Display / Touch',
  'Battery Issue',
  'Charging Port',
  'Water Damage',
  'Speaker / Mic',
  'Software Issue',
];

function detectWarrantyPreset(job) {
  if (!job || job.warrantyType !== 'warranty' || !job.warrantyDays) {
    return { presetId: '1m', customDays: '' };
  }
  const match = WARRANTY_PRESETS.find((p) => p.days === Number(job.warrantyDays));
  if (match) {
    return { presetId: match.id, customDays: '' };
  }
  return { presetId: 'custom', customDays: String(job.warrantyDays) };
}

export function NewJobForm({
  jobs,
  editingJob = null,
  onCreateJob,
  onUpdateJob,
  onCancelEdit,
  onToast,
}) {
  const isEditing = Boolean(editingJob);
  const displayJobId = useMemo(
    () => (isEditing ? editingJob.id : getNextJobId(jobs)),
    [isEditing, editingJob, jobs]
  );

  const fileInputRef = useRef(null);

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deviceBrand, setDeviceBrand] = useState('');
  const [deviceModel, setDeviceModel] = useState('');
  const [imei, setImei] = useState('');
  const [fault, setFault] = useState('');
  const [accessories, setAccessories] = useState(['SIM Tray']);
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [quote, setQuote] = useState('');
  const [sparePartCost, setSparePartCost] = useState('');
  const [advancePaid, setAdvancePaid] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [promisedDate, setPromisedDate] = useState(getTodayIsoDate(1));
  const [status, setStatus] = useState('Received');

  // Warranty state
  const [warrantyType, setWarrantyType] = useState('none');
  const [warrantyPresetId, setWarrantyPresetId] = useState('1m');
  const [customWarrantyDays, setCustomWarrantyDays] = useState('');
  const [warrantyTerms, setWarrantyTerms] = useState('');

  const [error, setError] = useState('');
  const [capturing, setCapturing] = useState(false);

  const resetForm = () => {
    setCustomerName('');
    setPhone('');
    setDeviceBrand('');
    setDeviceModel('');
    setImei('');
    setFault('');
    setAccessories(['SIM Tray']);
    setPhotoDataUrl('');
    setQuote('');
    setSparePartCost('');
    setAdvancePaid('');
    setPaymentMode('UPI');
    setPromisedDate(getTodayIsoDate(1));
    setStatus('Received');
    setWarrantyType('none');
    setWarrantyPresetId('1m');
    setCustomWarrantyDays('');
    setWarrantyTerms('');
    setError('');
  };

  useEffect(() => {
    if (editingJob) {
      setCustomerName(editingJob.customerName || '');
      setPhone(editingJob.phone || '');
      setDeviceBrand(editingJob.deviceBrand || '');
      setDeviceModel(editingJob.deviceModel || '');
      setImei(editingJob.imei || '');
      setFault(editingJob.fault || '');
      setAccessories(
        Array.isArray(editingJob.accessories) ? editingJob.accessories : []
      );
      setPhotoDataUrl(editingJob.photoDataUrl || '');
      setQuote(editingJob.quote ? String(editingJob.quote) : '');
      setSparePartCost(
        editingJob.sparePartCost ? String(editingJob.sparePartCost) : ''
      );
      setAdvancePaid(
        editingJob.advancePaid ? String(editingJob.advancePaid) : ''
      );
      setPaymentMode(editingJob.paymentMode || 'UPI');
      setPromisedDate(editingJob.promisedDate || getTodayIsoDate(1));
      setStatus(editingJob.status || 'Received');

      const wType = editingJob.warrantyType === 'warranty' ? 'warranty' : 'none';
      setWarrantyType(wType);
      const detected = detectWarrantyPreset(editingJob);
      setWarrantyPresetId(detected.presetId);
      setCustomWarrantyDays(detected.customDays);
      setWarrantyTerms(editingJob.warrantyTerms || '');
      setError('');
    } else {
      resetForm();
    }
  }, [editingJob]);

  const toggleAccessory = (item) => {
    setAccessories((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const processAndSetPhoto = async (rawDataUrl) => {
    if (!rawDataUrl) return;
    try {
      const compressed = await compressImageDataUrl(rawDataUrl, 800, 0.65);
      setPhotoDataUrl(compressed);
    } catch {
      onToast?.('Could not compress photo — please try again', 'error');
    }
  };

  const handleTakePhoto = async () => {
    setError('');
    if (Capacitor.isNativePlatform()) {
      try {
        setCapturing(true);
        const image = await Camera.getPhoto({
          quality: 70,
          width: 1000,
          allowEditing: false,
          resultType: CameraResultType.DataUrl,
          source: CameraSource.Prompt,
        });
        if (image?.dataUrl) {
          await processAndSetPhoto(image.dataUrl);
        }
        return;
      } catch (err) {
        const msg = String(err?.message || '').toLowerCase();
        if (!msg.includes('cancel')) {
          fileInputRef.current?.click();
        }
      } finally {
        setCapturing(false);
      }
      return;
    }

    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCapturing(true);
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        await processAndSetPhoto(reader.result);
      }
      setCapturing(false);
    };
    reader.onerror = () => {
      setCapturing(false);
      onToast?.('Could not read photo file', 'error');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const quoteNum = Number(quote || 0);
  const costNum = Number(sparePartCost || 0);
  const advNum = paymentMode === 'Pending' ? 0 : Number(advancePaid || 0);
  const balanceDue = Math.max(0, quoteNum - advNum);
  const estProfit = quoteNum - costNum;
  const photoSizeKB = useMemo(
    () => (photoDataUrl ? getDataUrlSizeKB(photoDataUrl) : 0),
    [photoDataUrl]
  );

  const resolveWarrantyPayload = () => {
    if (warrantyType !== 'warranty') {
      return {
        warrantyType: 'none',
        warrantyDays: 0,
        warrantyLabel: '',
        warrantyTerms: '',
      };
    }

    if (warrantyPresetId === 'custom') {
      const days = Math.max(0, Math.round(Number(customWarrantyDays || 0)));
      return {
        warrantyType: 'warranty',
        warrantyDays: days,
        warrantyLabel: days > 0 ? `${days} ${days === 1 ? 'Day' : 'Days'}` : '',
        warrantyTerms: warrantyTerms.trim(),
      };
    }

    const preset =
      WARRANTY_PRESETS.find((p) => p.id === warrantyPresetId) ||
      WARRANTY_PRESETS[2];
    return {
      warrantyType: 'warranty',
      warrantyDays: preset.days,
      warrantyLabel: preset.label,
      warrantyTerms: warrantyTerms.trim(),
    };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.replace(/\D/g, '');
    if (!customerName.trim()) {
      setError('Please enter customer name.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!deviceModel.trim()) {
      setError('Please enter the phone model.');
      return;
    }
    if (imei && imei.length !== 15) {
      setError('IMEI must be exactly 15 digits (or leave empty).');
      return;
    }
    if (!fault.trim()) {
      setError('Please enter the issue / fault.');
      return;
    }
    if (quoteNum <= 0) {
      setError('Please enter a valid quote amount in ₹.');
      return;
    }

    const warrantyPayload = resolveWarrantyPayload();
    if (
      warrantyPayload.warrantyType === 'warranty' &&
      warrantyPayload.warrantyDays <= 0
    ) {
      setError('Please enter custom warranty days (at least 1 day).');
      return;
    }

    const payload = {
      customerName: customerName.trim(),
      phone: cleanPhone,
      deviceBrand: deviceBrand.trim() || 'Mobile',
      deviceModel: deviceModel.trim(),
      imei,
      fault: fault.trim(),
      accessories,
      photoDataUrl,
      quote: quoteNum,
      sparePartCost: costNum,
      advancePaid: advNum,
      paymentMode,
      promisedDate,
      status,
      ...warrantyPayload,
    };

    if (isEditing) {
      const ok = onUpdateJob(editingJob.id, payload);
      if (ok !== false) {
        resetForm();
      }
    } else {
      const ok = onCreateJob({
        ...payload,
        id: displayJobId,
        status: 'Received',
      });
      if (ok !== false) {
        resetForm();
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5 animate-tab-enter">
      {/* Form Title Banner */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
            {isEditing ? 'Edit Repair Job' : 'New Counter Job'}
          </p>
          <h2 className="truncate text-lg font-extrabold text-[#0F172A]">
            {isEditing ? `Updating ${displayJobId}` : `Job ID: ${displayJobId}`}
          </h2>
        </div>

        {isEditing ? (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 hover:bg-slate-100 active:scale-[0.97]"
          >
            <X className="h-4 w-4" />
            <span>Cancel</span>
          </button>
        ) : (
          <span className="shrink-0 rounded-xl bg-blue-50 px-3 py-1.5 text-sm font-extrabold text-[#1D4ED8] ring-1 ring-blue-100 tabular-nums">
            {displayJobId}
          </span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* CARD 1: Customer & Phone */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3.5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#1D4ED8]">
            <User className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-extrabold text-[#0F172A]">
            1. Customer & Phone
          </h3>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700">
            Customer Name *
          </label>
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="e.g., Ramesh Reddy"
            className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm font-semibold text-[#0F172A] placeholder:font-normal placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700">
              Mobile Number *
            </label>
            <span
              className={`text-[11px] font-bold tabular-nums ${
                phone.length === 10 ? 'text-emerald-700' : 'text-slate-400'
              }`}
            >
              {phone.length}/10
            </span>
          </div>
          <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC] focus-within:border-[#2563EB] focus-within:bg-white">
            <span className="border-r border-slate-200 bg-slate-100/70 px-3 py-3 text-sm font-bold text-[#1D4ED8]">
              +91
            </span>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              required
              value={phone}
              onChange={(e) =>
                setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
              }
              placeholder="98490 12345"
              className="min-h-[48px] w-full bg-transparent px-3.5 text-base font-bold text-[#0F172A] tabular-nums placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-700">
            Phone Brand & Model *
          </label>
          <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
            {POPULAR_BRANDS.map((brand) => {
              const active = deviceBrand === brand;
              return (
                <button
                  key={brand}
                  type="button"
                  onClick={() => setDeviceBrand(brand)}
                  className={`min-h-[44px] shrink-0 rounded-xl border px-3 text-xs font-bold transition active:scale-[0.97] ${
                    active
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-blue-50'
                  }`}
                >
                  {brand}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={deviceBrand}
              onChange={(e) => setDeviceBrand(e.target.value)}
              placeholder="Brand (e.g., Samsung)"
              className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm font-semibold text-[#0F172A] placeholder:font-normal placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              required
              value={deviceModel}
              onChange={(e) => setDeviceModel(e.target.value)}
              placeholder="Model * (e.g., Galaxy S23)"
              className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm font-semibold text-[#0F172A] placeholder:font-normal placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700">
              IMEI Number (Optional)
            </label>
            <span
              className={`text-[11px] font-bold tabular-nums ${
                imei.length === 15
                  ? 'text-emerald-700'
                  : imei.length > 0
                  ? 'text-amber-700'
                  : 'text-slate-400'
              }`}
            >
              {imei.length}/15
            </span>
          </div>
          <input
            type="text"
            inputMode="numeric"
            maxLength={15}
            value={imei}
            onChange={(e) =>
              setImei(e.target.value.replace(/\D/g, '').slice(0, 15))
            }
            placeholder="Dial *#06# to check IMEI"
            className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm font-bold tracking-wide text-[#0F172A] tabular-nums placeholder:font-normal placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </div>
      </section>

      {/* CARD 2: Issue, Pricing & Warranty */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#1D4ED8]">
            <Wrench className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-extrabold text-[#0F172A]">
            2. Issue, Pricing & Warranty
          </h3>
        </div>

        {/* Fault */}
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-700">
            Phone Issue / Fault *
          </label>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {COMMON_FAULTS.map((item) => {
              const active = fault === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFault(item)}
                  className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold transition active:scale-[0.97] ${
                    active
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                      : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-blue-50'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
          <textarea
            rows={2}
            required
            value={fault}
            onChange={(e) => setFault(e.target.value)}
            placeholder="Describe fault or lock notes..."
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-sm font-semibold text-[#0F172A] placeholder:font-normal placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Pricing */}
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-700">
              Quote (₹) *
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              required
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              placeholder="1500"
              className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-base font-extrabold text-[#0F172A] tabular-nums focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-700">
              Part Cost (₹)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              value={sparePartCost}
              onChange={(e) => setSparePartCost(e.target.value)}
              placeholder="700"
              className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-base font-extrabold text-[#0F172A] tabular-nums focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-bold text-slate-700">
              Advance (₹)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              disabled={paymentMode === 'Pending'}
              value={paymentMode === 'Pending' ? '0' : advancePaid}
              onChange={(e) => setAdvancePaid(e.target.value)}
              placeholder="500"
              className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-base font-extrabold text-[#0F172A] tabular-nums disabled:opacity-50 focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Payment Mode */}
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-700">
            Payment Mode
          </label>
          <div className="grid grid-cols-3 gap-2">
            {PAYMENT_MODES.map((mode) => {
              const active = paymentMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setPaymentMode(mode);
                    if (mode === 'Pending') setAdvancePaid('0');
                  }}
                  className={`min-h-[44px] rounded-xl border text-xs font-bold transition active:scale-[0.97] ${
                    active
                      ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-blue-50'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </div>

        {/* Promised Date */}
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-700">
            Promised Delivery Date
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1D4ED8]" />
              <input
                type="date"
                value={promisedDate}
                onChange={(e) => setPromisedDate(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-2.5 text-sm font-bold text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setPromisedDate(getTodayIsoDate(0))}
              className="min-h-[46px] shrink-0 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-bold text-[#1D4ED8] hover:bg-blue-50 active:scale-[0.97]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setPromisedDate(getTodayIsoDate(1))}
              className="min-h-[46px] shrink-0 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-xs font-bold text-[#1D4ED8] hover:bg-blue-50 active:scale-[0.97]"
            >
              Tomorrow
            </button>
          </div>
        </div>

        {/* Status selector (when editing existing job) */}
        {isEditing && (
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">
              Repair Status
            </label>
            <div className="grid grid-cols-5 gap-1">
              {REPAIR_STAGES.map((stage) => {
                const active = status === stage;
                return (
                  <button
                    key={stage}
                    type="button"
                    onClick={() => setStatus(stage)}
                    className={`min-h-[44px] rounded-xl border px-1 text-[10px] font-bold leading-tight transition active:scale-[0.96] ${
                      active
                        ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                        : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-blue-50'
                    }`}
                  >
                    {stage}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* WARRANTY SEGMENTED TOGGLE */}
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
          <label className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Warranty
          </label>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => setWarrantyType('warranty')}
              className={`inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg text-sm font-extrabold transition active:scale-[0.98] ${
                warrantyType === 'warranty'
                  ? 'bg-[#1D4ED8] text-white shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Warranty</span>
            </button>
            <button
              type="button"
              onClick={() => setWarrantyType('none')}
              className={`inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-lg text-sm font-extrabold transition active:scale-[0.98] ${
                warrantyType === 'none'
                  ? 'bg-white text-[#0F172A] shadow-sm ring-1 ring-slate-200'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              <ShieldOff className="h-4 w-4 shrink-0" />
              <span>No Warranty</span>
            </button>
          </div>

          {warrantyType === 'warranty' && (
            <div className="mt-3 space-y-3">
              <div>
                <p className="mb-1.5 text-[11px] font-bold text-slate-600">
                  Duration (starts when status is marked Delivered)
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {WARRANTY_PRESETS.map((preset) => {
                    const active = warrantyPresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setWarrantyPresetId(preset.id)}
                        className={`min-h-[44px] rounded-xl border px-2 text-xs font-bold transition active:scale-[0.97] ${
                          active
                            ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8] ring-1 ring-[#1D4ED8]'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-blue-50/50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {warrantyPresetId === 'custom' && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Custom Warranty Days *
                  </label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="3650"
                    value={customWarrantyDays}
                    onChange={(e) =>
                      setCustomWarrantyDays(e.target.value.replace(/\D/g, ''))
                    }
                    placeholder="e.g., 45"
                    className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-bold text-[#0F172A] tabular-nums focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">
                  Warranty Terms (Optional)
                </label>
                <input
                  type="text"
                  value={warrantyTerms}
                  onChange={(e) => setWarrantyTerms(e.target.value)}
                  placeholder={DEFAULT_WARRANTY_TERMS}
                  className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* CARD 3: Photo & Accessories */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#1D4ED8]">
            <PackageCheck className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-extrabold text-[#0F172A]">
            3. Photo & Accessories
          </h3>
        </div>

        {/* Photo Capture with Compression */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700">
              Phone Condition Photo (Optional)
            </label>
            {photoDataUrl && (
              <span className="text-[11px] font-bold text-emerald-700 tabular-nums">
                Saved ~{photoSizeKB} KB
              </span>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />

          {!photoDataUrl ? (
            <button
              type="button"
              onClick={handleTakePhoto}
              disabled={capturing}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/50 px-4 text-sm font-bold text-[#1D4ED8] transition hover:bg-blue-50 active:scale-[0.98]"
            >
              <CameraIcon className="h-5 w-5 shrink-0" />
              <span>
                {capturing ? 'Processing Photo...' : 'Take / Upload Phone Photo'}
              </span>
            </button>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC] p-2.5">
              <img
                src={photoDataUrl}
                alt="Phone condition"
                className="max-h-52 w-full rounded-lg object-cover"
              />
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleTakePhoto}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-3 text-xs font-bold text-white active:scale-[0.97]"
                >
                  <CameraIcon className="h-4 w-4" />
                  <span>Retake</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoDataUrl('')}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 active:scale-[0.97]"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Accessories */}
        <div>
          <label className="mb-1.5 block text-xs font-bold text-slate-700">
            Accessories Received
          </label>
          <div className="grid grid-cols-2 gap-2">
            {ACCESSORY_CHIPS.map((chip) => {
              const selected = accessories.includes(chip);
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => toggleAccessory(chip)}
                  className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition active:scale-[0.97] ${
                    selected
                      ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      selected ? 'text-[#1D4ED8]' : 'text-slate-300'
                    }`}
                  />
                  <span>{chip}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sticky Live Summary + Save Button */}
      <div className="sticky bottom-[74px] z-20 rounded-2xl border border-blue-200 bg-white/95 p-3 shadow-lg backdrop-blur-sm">
        <div className="mb-2.5 grid grid-cols-2 gap-2 rounded-xl bg-[#F8FAFC] px-3 py-2 ring-1 ring-slate-200">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
              Balance Due
            </p>
            <p
              className={`text-base font-extrabold tabular-nums ${
                balanceDue > 0 ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {formatINR(balanceDue)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
              Est. Profit
            </p>
            <p
              className={`text-base font-extrabold tabular-nums ${
                estProfit < 0 ? 'text-red-600' : 'text-[#1D4ED8]'
              }`}
            >
              {formatINR(estProfit)}
            </p>
          </div>
        </div>

        <button
          type="submit"
          className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-blue-800 active:scale-[0.98]"
        >
          <Save className="h-4 w-4 shrink-0" />
          <span>{isEditing ? `Save Changes to ${displayJobId}` : `Save Job ${displayJobId}`}</span>
        </button>
      </div>
    </form>
  );
}
