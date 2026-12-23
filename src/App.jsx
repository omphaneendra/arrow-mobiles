import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { storeService } from './services/storeService';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { RepairsList } from './components/RepairsList';
import { NewJobForm } from './components/NewJobForm';
import { CatalogView } from './components/CatalogView';
import { LedgerView } from './components/LedgerView';
import { JobDetailsSheet } from './components/JobDetailsSheet';
import { ReceiptModal } from './components/ReceiptModal';
import { CollectPaymentModal } from './components/CollectPaymentModal';
import { ConfirmModal } from './components/ConfirmModal';
import { SettingsBackupModal } from './components/SettingsBackupModal';

export default function App() {
  const [activeTab, setActiveTab] = useState('repairs');
  const [jobs, setJobs] = useState(() => storeService.getJobs());
  const [catalog, setCatalog] = useState(() => storeService.getCatalog());

  const [selectedJobId, setSelectedJobId] = useState(null);
  const [editingJob, setEditingJob] = useState(null);
  const [receiptJobId, setReceiptJobId] = useState(null);
  const [collectJobId, setCollectJobId] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmState, setConfirmState] = useState(null);

  const [toast, setToast] = useState(null); // { message, variant: 'success' | 'error' }
  const toastTimerRef = useRef(null);

  const showToast = (message, variant = 'success') => {
    setToast({ message, variant });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, variant === 'error' ? 3800 : 2500);
  };

  // Derive fresh object references from jobs array so modals/sheets stay synced
  const selectedJob = useMemo(
    () => (selectedJobId ? jobs.find((j) => j.id === selectedJobId) || null : null),
    [jobs, selectedJobId]
  );

  const receiptJob = useMemo(
    () => (receiptJobId ? jobs.find((j) => j.id === receiptJobId) || null : null),
    [jobs, receiptJobId]
  );

  const collectJob = useMemo(
    () => (collectJobId ? jobs.find((j) => j.id === collectJobId) || null : null),
    [jobs, collectJobId]
  );

  const activeJobCount = useMemo(
    () => jobs.filter((j) => j.status !== 'Delivered').length,
    [jobs]
  );

  const handleSelectTab = (tabId) => {
    if (tabId !== 'new-job' && editingJob) {
      setEditingJob(null);
    }
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleCreateJob = (jobInput) => {
    const res = storeService.createJob(jobInput);
    if (!res.ok) {
      showToast(res.message || 'Could not save job', 'error');
      return false;
    }
    setJobs(res.jobs);
    setEditingJob(null);
    setActiveTab('repairs');
    setReceiptJobId(res.job.id);
    showToast(`Job ${res.job.id} saved`);
    return true;
  };

  const handleStartEditJob = (job) => {
    setSelectedJobId(null);
    setEditingJob(job);
    setActiveTab('new-job');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleUpdateJob = (jobId, patch) => {
    const res = storeService.updateJob(jobId, patch);
    if (!res.ok) {
      showToast(res.message || 'Could not update job', 'error');
      return false;
    }
    setJobs(res.jobs);
    setEditingJob(null);
    setActiveTab('repairs');
    showToast(`Updated ${jobId}`);
    return true;
  };

  const handleCancelEditJob = () => {
    setEditingJob(null);
    setActiveTab('repairs');
  };

  const handleAdvanceStatus = (jobId, nextStatus) => {
    const res = storeService.updateJobStatus(jobId, nextStatus);
    if (!res.ok) {
      showToast(res.message || 'Could not update status', 'error');
      return;
    }
    setJobs(res.jobs);
    showToast(`Updated to ${nextStatus}`);
  };

  const handleRequestDeleteJob = (job) => {
    setConfirmState({
      title: `Delete ${job.id}?`,
      message: `Delete ${job.id} (${job.customerName})? This cannot be undone and will update your Ledger totals immediately.`,
      confirmLabel: 'Delete',
      onConfirm: () => {
        const res = storeService.deleteJob(job.id);
        setConfirmState(null);
        if (!res.ok) {
          showToast(res.message || 'Could not delete job', 'error');
          return;
        }
        setJobs(res.jobs);
        if (selectedJobId === job.id) setSelectedJobId(null);
        if (receiptJobId === job.id) setReceiptJobId(null);
        if (collectJobId === job.id) setCollectJobId(null);
        if (editingJob?.id === job.id) setEditingJob(null);
        showToast('Job deleted');
      },
    });
  };

  const handleCollectPayment = (jobId, amount, mode) => {
    const res = storeService.collectBalancePayment(jobId, amount, mode);
    if (!res.ok) {
      showToast(res.message || 'Could not save payment', 'error');
      return;
    }
    setJobs(res.jobs);
    setCollectJobId(null);
    showToast(`Payment saved (${mode})`);
  };

  const handleAdjustStock = (itemId, delta) => {
    const res = storeService.adjustCatalogStock(itemId, delta);
    if (!res.ok) {
      showToast(res.message || 'Could not update stock', 'error');
      return;
    }
    setCatalog(res.catalog);
    showToast('Stock updated');
  };

  const handleSaveCatalogItem = (item) => {
    const res = storeService.upsertCatalogItem(item);
    if (!res.ok) {
      showToast(res.message || 'Could not save item', 'error');
      return false;
    }
    setCatalog(res.catalog);
    showToast(item.id ? 'Item updated' : 'Item added');
    return true;
  };

  const handleRequestDeleteCatalogItem = (item) => {
    setConfirmState({
      title: 'Delete Catalog Item?',
      message: `Delete "${item.name}" from your catalog? This cannot be undone.`,
      confirmLabel: 'Delete',
      onConfirm: () => {
        const res = storeService.deleteCatalogItem(item.id);
        setConfirmState(null);
        if (!res.ok) {
          showToast(res.message || 'Could not delete item', 'error');
          return;
        }
        setCatalog(res.catalog);
        showToast('Item deleted');
      },
    });
  };

  const handleRestoreComplete = (restoredJobs, restoredCatalog) => {
    setJobs(restoredJobs);
    setCatalog(restoredCatalog);
    setSelectedJobId(null);
    setEditingJob(null);
    setReceiptJobId(null);
    setCollectJobId(null);
    showToast(`Restored ${restoredJobs.length} jobs & ${restoredCatalog.length} items`);
  };

  const handleClearAllData = () => {
    const res = storeService.clearAllData();
    if (!res.ok) {
      showToast(res.error || 'Could not clear data', 'error');
      return;
    }
    setJobs([]);
    setCatalog([]);
    setSelectedJobId(null);
    setEditingJob(null);
    setReceiptJobId(null);
    setCollectJobId(null);
    setActiveTab('repairs');
    showToast('All data cleared');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Header onOpenSettings={() => setSettingsOpen(true)} />

      <main className="mx-auto max-w-2xl px-3.5 pb-28 pt-3.5">
        {activeTab === 'repairs' && (
          <RepairsList
            jobs={jobs}
            onAdvanceStatus={handleAdvanceStatus}
            onOpenDetails={(job) => setSelectedJobId(job.id)}
            onOpenCollect={(job) => setCollectJobId(job.id)}
            onEditJob={handleStartEditJob}
            onDeleteJob={handleRequestDeleteJob}
            onNewJobClick={() => {
              setEditingJob(null);
              setActiveTab('new-job');
            }}
          />
        )}

        {activeTab === 'new-job' && (
          <NewJobForm
            jobs={jobs}
            editingJob={editingJob}
            onCreateJob={handleCreateJob}
            onUpdateJob={handleUpdateJob}
            onCancelEdit={handleCancelEditJob}
            onToast={showToast}
          />
        )}

        {activeTab === 'ledger' && (
          <LedgerView
            jobs={jobs}
            catalog={catalog}
            onOpenDetails={(job) => setSelectedJobId(job.id)}
            onOpenReceipt={(job) => setReceiptJobId(job.id)}
            onOpenCollect={(job) => setCollectJobId(job.id)}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === 'catalog' && (
          <CatalogView
            catalog={catalog}
            onAdjustStock={handleAdjustStock}
            onSaveItem={handleSaveCatalogItem}
            onDeleteItem={handleRequestDeleteCatalogItem}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        activeJobCount={activeJobCount}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-24 left-1/2 z-[70] flex max-w-[92vw] items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold text-white shadow-lg animate-toast ${
            toast.variant === 'error' ? 'bg-red-700' : 'bg-[#0F172A]'
          }`}
        >
          {toast.variant === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-red-200" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          )}
          <span className="truncate">{toast.message}</span>
        </div>
      )}

      {/* Job Details Slide-Up Sheet */}
      {selectedJob && (
        <JobDetailsSheet
          job={selectedJob}
          onClose={() => setSelectedJobId(null)}
          onAdvanceStatus={handleAdvanceStatus}
          onOpenReceipt={(job) => setReceiptJobId(job.id)}
          onOpenCollect={(job) => setCollectJobId(job.id)}
          onEdit={handleStartEditJob}
          onDelete={handleRequestDeleteJob}
        />
      )}

      {/* Offline Repair Receipt Modal */}
      {receiptJob && (
        <ReceiptModal
          job={receiptJob}
          onClose={() => setReceiptJobId(null)}
          onToast={showToast}
        />
      )}

      {/* Collect Payment Modal */}
      {collectJob && (
        <CollectPaymentModal
          job={collectJob}
          onClose={() => setCollectJobId(null)}
          onConfirm={handleCollectPayment}
        />
      )}

      {/* Settings & Backup Modal */}
      <SettingsBackupModal
        open={settingsOpen}
        jobsCount={jobs.length}
        catalogCount={catalog.length}
        onClose={() => setSettingsOpen(false)}
        onRestoreComplete={handleRestoreComplete}
        onClearAllData={handleClearAllData}
        onToast={showToast}
      />

      {/* Custom In-App Confirmation Modal */}
      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        message={confirmState?.message || ''}
        confirmLabel={confirmState?.confirmLabel || 'Delete'}
        onConfirm={() => confirmState?.onConfirm?.()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
