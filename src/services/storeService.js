export const STORE_INFO = {
  name: 'Arrow Mobiles',
  tagline: 'Sales & Chip-Level Repair Center',
  location: 'Gandhi Nagar, Hyderabad',
  address: 'Shop 4, Main Road, Gandhi Nagar, Hyderabad - 500080',
  whatsappNumber: '919849012345',
  displayPhone: '+91 98490 12345',
};

export const REPAIR_STAGES = [
  'Received',
  'Diagnosing',
  'Repairing',
  'Ready',
  'Delivered',
];

export const ACCESSORY_CHIPS = [
  'SIM Tray',
  'Back Case',
  'Charger',
  'Memory Card',
];

export const PAYMENT_MODES = ['UPI', 'Cash', 'Pending'];

export const CATALOG_CATEGORIES = [
  'All',
  'Cases',
  'Tempered Glass',
  'Chargers',
  'Used Phones',
];

export const CONDITION_GRADES = [
  'Brand New',
  'Grade A+ (Mint)',
  'Grade A (Excellent)',
  'Grade B (Good)',
];

export const WARRANTY_PRESETS = [
  { id: '7d', label: '7 Days', days: 7 },
  { id: '15d', label: '15 Days', days: 15 },
  { id: '1m', label: '1 Month', days: 30 },
  { id: '3m', label: '3 Months', days: 90 },
  { id: '6m', label: '6 Months', days: 180 },
  { id: 'custom', label: 'Custom Days', days: null },
];

export const DEFAULT_WARRANTY_TERMS =
  'Parts only — no physical or water damage';

const JOBS_STORAGE_KEY = 'arrow_mobiles_jobs_v1';
const CATALOG_STORAGE_KEY = 'arrow_mobiles_catalog_v1';

const MS_PER_DAY = 86400000;

export function getTodayIsoDate(daysOffset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatINR(amount) {
  const num = Number(amount || 0);
  const sign = num < 0 ? '-' : '';
  return `${sign}₹${new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.abs(num))}`;
}

export function formatDisplayDate(dateInput) {
  if (!dateInput) return 'Not Set';
  let parsed;
  if (dateInput instanceof Date) {
    parsed = dateInput;
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(String(dateInput))) {
    parsed = new Date(`${dateInput}T00:00:00`);
  } else {
    parsed = new Date(dateInput);
  }
  if (Number.isNaN(parsed.getTime())) return String(dateInput);
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function toLocalMidnight(dateInput) {
  const d = dateInput instanceof Date ? new Date(dateInput) : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function getBalanceDue(job) {
  const quote = Number(job?.quote || 0);
  const advance = Number(job?.advancePaid || 0);
  return Math.max(0, quote - advance);
}

export function getJobProfit(job) {
  const quote = Number(job?.quote || 0);
  const cost = Number(job?.sparePartCost || 0);
  return quote - cost;
}

export function isPendingUdhaar(job) {
  return getBalanceDue(job) > 0;
}

export function getWarrantyLabelFromDays(days, fallbackLabel = '') {
  if (fallbackLabel && String(fallbackLabel).trim()) {
    return String(fallbackLabel).trim();
  }
  const d = Number(days || 0);
  if (d <= 0) return '';
  const preset = WARRANTY_PRESETS.find((p) => p.days === d);
  if (preset) return preset.label;
  return `${d} ${d === 1 ? 'Day' : 'Days'}`;
}

/**
 * Safely migrate any existing job record (including older v1 records without warranty fields).
 */
export function normalizeJob(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const now = new Date().toISOString();
  const status = REPAIR_STAGES.includes(raw.status) ? raw.status : 'Received';
  const rawDays = Math.max(0, Math.round(Number(raw.warrantyDays || 0)));
  const hasWarranty = raw.warrantyType === 'warranty' && rawDays > 0;

  const createdAt = raw.createdAt || now;
  const updatedAt = raw.updatedAt || createdAt;
  const deliveredAt =
    status === 'Delivered'
      ? raw.deliveredAt || updatedAt || createdAt
      : raw.deliveredAt || null;

  return {
    id: String(raw.id || '').trim().toUpperCase(),
    customerName: String(raw.customerName || '').trim(),
    phone: String(raw.phone || '').replace(/\D/g, '').slice(-10),
    deviceBrand: String(raw.deviceBrand || '').trim(),
    deviceModel: String(raw.deviceModel || '').trim(),
    imei: String(raw.imei || '').replace(/\D/g, '').slice(0, 15),
    fault: String(raw.fault || '').trim(),
    accessories: Array.isArray(raw.accessories)
      ? raw.accessories.map((a) => String(a))
      : [],
    photoDataUrl: typeof raw.photoDataUrl === 'string' ? raw.photoDataUrl : '',
    quote: Math.max(0, Number(raw.quote || 0)),
    sparePartCost: Math.max(0, Number(raw.sparePartCost || 0)),
    advancePaid: Math.max(0, Number(raw.advancePaid || 0)),
    paymentMode: PAYMENT_MODES.includes(raw.paymentMode)
      ? raw.paymentMode
      : 'UPI',
    promisedDate: raw.promisedDate || getTodayIsoDate(1),
    status,
    warrantyType: hasWarranty ? 'warranty' : 'none',
    warrantyDays: hasWarranty ? rawDays : 0,
    warrantyLabel: hasWarranty
      ? getWarrantyLabelFromDays(rawDays, raw.warrantyLabel)
      : '',
    warrantyTerms: hasWarranty ? String(raw.warrantyTerms || '').trim() : '',
    deliveredAt: status === 'Delivered' ? deliveredAt : null,
    createdAt,
    updatedAt,
  };
}

export function normalizeCatalogItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const validCategories = CATALOG_CATEGORIES.filter((c) => c !== 'All');
  return {
    id: String(raw.id || `CAT-${Date.now().toString(36).toUpperCase()}`),
    name: String(raw.name || '').trim(),
    compatibility: String(raw.compatibility || '').trim(),
    category: validCategories.includes(raw.category) ? raw.category : 'Cases',
    price: Math.max(0, Number(raw.price || 0)),
    stock: Math.max(0, Math.round(Number(raw.stock || 0))),
    condition: CONDITION_GRADES.includes(raw.condition)
      ? raw.condition
      : 'Brand New',
  };
}

/**
 * Computes live warranty countdown starting strictly from delivery date.
 */
export function getWarrantyInfo(job, referenceDate = new Date()) {
  if (!job || job.warrantyType !== 'warranty' || Number(job.warrantyDays || 0) <= 0) {
    return {
      state: 'none',
      label: 'No Warranty',
      badgeText: 'No Warranty',
      detailText: 'No warranty included',
      whatsappText: 'No Warranty',
      terms: '',
      daysLeft: 0,
      expiryDate: null,
      expiryFormatted: '',
      deliveredFormatted: '',
    };
  }

  const days = Math.round(Number(job.warrantyDays));
  const label = getWarrantyLabelFromDays(days, job.warrantyLabel);
  const terms = String(job.warrantyTerms || '').trim();

  if (job.status !== 'Delivered') {
    return {
      state: 'pending',
      label,
      badgeText: `Warranty: ${label} (starts on delivery)`,
      detailText: `${label} warranty starts on delivery date`,
      whatsappText: `${label} (starts on delivery)`,
      terms,
      daysLeft: days,
      expiryDate: null,
      expiryFormatted: '',
      deliveredFormatted: '',
    };
  }

  const startRaw = job.deliveredAt || job.updatedAt || job.createdAt || referenceDate;
  const startMidnight = toLocalMidnight(startRaw) || toLocalMidnight(referenceDate);
  const todayMidnight = toLocalMidnight(referenceDate);

  const expiryDate = new Date(startMidnight);
  expiryDate.setDate(expiryDate.getDate() + days);

  const daysLeft = Math.round((expiryDate.getTime() - todayMidnight.getTime()) / MS_PER_DAY);
  const expiryFormatted = formatDisplayDate(expiryDate);
  const deliveredFormatted = formatDisplayDate(startMidnight);

  if (daysLeft < 0) {
    return {
      state: 'expired',
      label,
      badgeText: 'Warranty Expired',
      detailText: `Expired on ${expiryFormatted}`,
      whatsappText: `${label} (expired on ${expiryFormatted})`,
      terms,
      daysLeft,
      expiryDate,
      expiryFormatted,
      deliveredFormatted,
    };
  }

  const dayText =
    daysLeft === 0 ? 'Last day' : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`;

  return {
    state: 'active',
    label,
    badgeText: `Warranty • ${dayText}`,
    detailText: `Valid till ${expiryFormatted}`,
    whatsappText: `${label} (valid till ${expiryFormatted})`,
    terms,
    daysLeft,
    expiryDate,
    expiryFormatted,
    deliveredFormatted,
  };
}

/**
 * Generates next auto ID: starts cleanly at AM-1001 when empty,
 * otherwise continues from highest existing AM-XXXX + 1.
 */
export function getNextJobId(jobs) {
  let maxNum = 1000;
  for (const job of jobs || []) {
    const match = String(job?.id || '').match(/^AM-(\d+)$/i);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `AM-${maxNum + 1}`;
}

function sortJobsDesc(jobs) {
  return [...jobs].sort((a, b) => {
    const numA = parseInt(String(a.id).replace(/\D/g, ''), 10) || 0;
    const numB = parseInt(String(b.id).replace(/\D/g, ''), 10) || 0;
    if (numB !== numA) return numB - numA;
    return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
  });
}

export function buildJobReceiptText(job) {
  const balance = getBalanceDue(job);
  const warranty = getWarrantyInfo(job);
  const deviceLabel = [job.deviceBrand, job.deviceModel].filter(Boolean).join(' ');

  const statusLine =
    job.status === 'Ready'
      ? `Good news! Your *${deviceLabel}* is *READY* for pickup.`
      : job.status === 'Delivered'
      ? `Thank you for visiting Arrow Mobiles! Your *${deviceLabel}* has been delivered.`
      : `Repair update for your *${deviceLabel}*.`;

  const lines = [
    `*${STORE_INFO.name}, ${STORE_INFO.location}*`,
    `Hello ${job.customerName || 'Customer'},`,
    statusLine,
    '',
    `Job ID: *${job.id}*`,
    `Phone: ${deviceLabel}`,
    `Issue: ${job.fault}`,
    `Status: *${job.status}*`,
    `Quote: ${formatINR(job.quote)} | Advance: ${formatINR(job.advancePaid)}`,
    `Balance Due: *${formatINR(balance)}*`,
    `Warranty: ${warranty.whatsappText}`,
  ];

  if (warranty.state !== 'none' && warranty.terms) {
    lines.push(`Terms: ${warranty.terms}`);
  }

  lines.push('', `— ${STORE_INFO.name}, ${STORE_INFO.location}`);
  return lines.join('\n');
}

export function buildWhatsAppJobUrl(job) {
  const cleanPhone = String(job?.phone || '').replace(/\D/g, '').slice(-10);
  const message = buildJobReceiptText(job);
  return `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function buildStoreWhatsAppUrl(messageText) {
  return `https://wa.me/${STORE_INFO.whatsappNumber}?text=${encodeURIComponent(messageText)}`;
}

function readLocalArray(key, normalizer) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizer).filter(Boolean);
  } catch (err) {
    console.warn(`localStorage read failed for ${key}:`, err);
    return [];
  }
}

function writeLocal(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return { ok: true };
  } catch (err) {
    const isQuota =
      err?.name === 'QuotaExceededError' ||
      err?.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err?.code === 22 ||
      err?.code === 1014;
    if (isQuota) {
      return {
        ok: false,
        error: 'quota',
        message:
          'Phone storage is full. Delete old photos/jobs or export a backup first.',
      };
    }
    return {
      ok: false,
      error: 'storage',
      message: 'Could not save data on this phone. Please try again.',
    };
  }
}

export function estimateStorageUsageKB() {
  try {
    const jobsRaw = localStorage.getItem(JOBS_STORAGE_KEY) || '';
    const catRaw = localStorage.getItem(CATALOG_STORAGE_KEY) || '';
    return Math.round((jobsRaw.length + catRaw.length) / 1024);
  } catch {
    return 0;
  }
}

export const storeService = {
  getJobs() {
    const jobs = readLocalArray(JOBS_STORAGE_KEY, normalizeJob);
    return sortJobsDesc(jobs);
  },

  getJobById(jobId) {
    const normalized = String(jobId || '').trim().toUpperCase();
    return this.getJobs().find((j) => j.id.toUpperCase() === normalized) || null;
  },

  createJob(jobInput) {
    const jobs = this.getJobs();
    const id = jobInput.id || getNextJobId(jobs);
    const now = new Date().toISOString();
    const newJob = normalizeJob({
      ...jobInput,
      id,
      status: jobInput.status || 'Received',
      createdAt: now,
      updatedAt: now,
    });

    const updated = sortJobsDesc([newJob, ...jobs]);
    const writeRes = writeLocal(JOBS_STORAGE_KEY, updated);
    if (!writeRes.ok) {
      return { ok: false, error: writeRes.error, message: writeRes.message, jobs };
    }
    return { ok: true, job: newJob, jobs: updated };
  },

  updateJob(jobId, patch) {
    const jobs = this.getJobs();
    const now = new Date().toISOString();
    let updatedJob = null;

    const nextJobs = jobs.map((job) => {
      if (job.id !== jobId) return job;
      const merged = {
        ...job,
        ...patch,
        id: job.id,
        updatedAt: now,
      };
      if (merged.status === 'Delivered' && !merged.deliveredAt) {
        merged.deliveredAt = now;
      } else if (merged.status !== 'Delivered') {
        merged.deliveredAt = null;
      }
      updatedJob = normalizeJob(merged);
      return updatedJob;
    });

    if (!updatedJob) {
      return { ok: false, error: 'not_found', message: 'Job not found.', jobs };
    }

    const sorted = sortJobsDesc(nextJobs);
    const writeRes = writeLocal(JOBS_STORAGE_KEY, sorted);
    if (!writeRes.ok) {
      return { ok: false, error: writeRes.error, message: writeRes.message, jobs };
    }
    return { ok: true, job: updatedJob, jobs: sorted };
  },

  updateJobStatus(jobId, nextStatus) {
    const existing = this.getJobById(jobId);
    if (!existing) {
      return { ok: false, error: 'not_found', message: 'Job not found.', jobs: this.getJobs() };
    }
    const now = new Date().toISOString();
    return this.updateJob(jobId, {
      status: nextStatus,
      deliveredAt:
        nextStatus === 'Delivered' ? existing.deliveredAt || now : null,
    });
  },

  deleteJob(jobId) {
    const jobs = this.getJobs();
    const target = jobs.find((j) => j.id === jobId) || null;
    if (!target) {
      return { ok: false, error: 'not_found', message: 'Job not found.', jobs };
    }
    const nextJobs = jobs.filter((j) => j.id !== jobId);
    const writeRes = writeLocal(JOBS_STORAGE_KEY, nextJobs);
    if (!writeRes.ok) {
      return { ok: false, error: writeRes.error, message: writeRes.message, jobs };
    }
    return { ok: true, deleted: target, jobs: nextJobs };
  },

  collectBalancePayment(jobId, amountPaid, paymentMode = 'UPI') {
    const existing = this.getJobById(jobId);
    if (!existing) {
      return { ok: false, error: 'not_found', message: 'Job not found.', jobs: this.getJobs() };
    }
    const newAdvance = Number(existing.advancePaid || 0) + Number(amountPaid || 0);
    return this.updateJob(jobId, {
      advancePaid: Math.min(Number(existing.quote || 0), newAdvance),
      paymentMode,
    });
  },

  getCatalog() {
    return readLocalArray(CATALOG_STORAGE_KEY, normalizeCatalogItem);
  },

  adjustCatalogStock(itemId, delta) {
    const items = this.getCatalog();
    const next = items.map((item) =>
      item.id === itemId
        ? { ...item, stock: Math.max(0, Number(item.stock || 0) + delta) }
        : item
    );
    const writeRes = writeLocal(CATALOG_STORAGE_KEY, next);
    if (!writeRes.ok) {
      return { ok: false, error: writeRes.error, message: writeRes.message, catalog: items };
    }
    return { ok: true, catalog: next };
  },

  upsertCatalogItem(itemInput) {
    const items = this.getCatalog();
    const exists = Boolean(itemInput.id && items.some((i) => i.id === itemInput.id));
    let next;
    let savedItem;

    if (exists) {
      savedItem = normalizeCatalogItem(itemInput);
      next = items.map((i) => (i.id === itemInput.id ? savedItem : i));
    } else {
      const newId = `CAT-${Date.now().toString(36).toUpperCase()}-${Math.floor(
        Math.random() * 90 + 10
      )}`;
      savedItem = normalizeCatalogItem({ ...itemInput, id: newId });
      next = [savedItem, ...items];
    }

    const writeRes = writeLocal(CATALOG_STORAGE_KEY, next);
    if (!writeRes.ok) {
      return { ok: false, error: writeRes.error, message: writeRes.message, catalog: items };
    }
    return { ok: true, item: savedItem, catalog: next };
  },

  deleteCatalogItem(itemId) {
    const items = this.getCatalog();
    const target = items.find((i) => i.id === itemId) || null;
    if (!target) {
      return { ok: false, error: 'not_found', message: 'Item not found.', catalog: items };
    }
    const next = items.filter((i) => i.id !== itemId);
    const writeRes = writeLocal(CATALOG_STORAGE_KEY, next);
    if (!writeRes.ok) {
      return { ok: false, error: writeRes.error, message: writeRes.message, catalog: items };
    }
    return { ok: true, deleted: target, catalog: next };
  },

  exportBackupJson() {
    const payload = {
      app: 'Arrow Mobiles',
      version: 2,
      exportedAt: new Date().toISOString(),
      jobs: this.getJobs(),
      catalog: this.getCatalog(),
    };
    return JSON.stringify(payload, null, 2);
  },

  validateAndParseBackup(rawJson) {
    let parsed;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      return { ok: false, error: 'Invalid JSON file or text. Please check the backup.' };
    }

    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Backup data format is not recognized.' };
    }

    const rawJobs = Array.isArray(parsed.jobs) ? parsed.jobs : null;
    const rawCatalog = Array.isArray(parsed.catalog) ? parsed.catalog : null;

    if (!rawJobs && !rawCatalog) {
      return {
        ok: false,
        error: 'Backup must include a "jobs" or "catalog" list.',
      };
    }

    const jobs = (rawJobs || []).map(normalizeJob).filter((j) => j && j.id);
    const catalog = (rawCatalog || [])
      .map(normalizeCatalogItem)
      .filter((c) => c && c.name);

    return { ok: true, jobs: sortJobsDesc(jobs), catalog };
  },

  restoreBackup(rawJson) {
    const parsed = this.validateAndParseBackup(rawJson);
    if (!parsed.ok) return parsed;

    const prevJobs = this.getJobs();
    const prevCatalog = this.getCatalog();

    const jobsWrite = writeLocal(JOBS_STORAGE_KEY, parsed.jobs);
    if (!jobsWrite.ok) {
      return { ok: false, error: jobsWrite.message };
    }
    const catWrite = writeLocal(CATALOG_STORAGE_KEY, parsed.catalog);
    if (!catWrite.ok) {
      // Roll back jobs so localStorage stays consistent
      writeLocal(JOBS_STORAGE_KEY, prevJobs);
      writeLocal(CATALOG_STORAGE_KEY, prevCatalog);
      return { ok: false, error: catWrite.message };
    }

    return { ok: true, jobs: parsed.jobs, catalog: parsed.catalog };
  },

  clearAllData() {
    const jRes = writeLocal(JOBS_STORAGE_KEY, []);
    const cRes = writeLocal(CATALOG_STORAGE_KEY, []);
    if (!jRes.ok || !cRes.ok) {
      return {
        ok: false,
        error: jRes.message || cRes.message || 'Could not clear data.',
      };
    }
    return { ok: true, jobs: [], catalog: [] };
  },
};
