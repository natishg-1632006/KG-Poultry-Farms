import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  dbGetBatches,
  dbGetBatchFinances,
  dbSaveBatchFinance,
  dbDeleteBatchFinance,
  dbGetDispatches,
  dbLogAuditEvent
} from '../services/dbService';
import { calculateBatchFinancialSummary, formatINR } from '../utils/calculations';
import { getFinanceCategoryLabel } from '../constants/financeCategories';
import { DashboardKpiCard } from '../components/common/DashboardKpiCard';
import { FinanceEntryModal } from '../components/finance/FinanceEntryModal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { Badge } from '../components/common/Badge';
import CustomSelect from '../components/common/CustomSelect';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Scale,
  IndianRupee,
  Plus,
  Edit,
  Trash2,
  Search,
  Layers,
  CheckCircle2,
  Info
} from 'lucide-react';

export const FinancePage = () => {
  const { userProfile } = useAuth();
  const { language, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [batches, setBatches] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [entries, setEntries] = useState([]);
  const [dispatchedWeightKg, setDispatchedWeightKg] = useState(0);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'income' | 'expense'
  const [search, setSearch] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalDefaultType, setModalDefaultType] = useState('expense');
  const [editingEntry, setEditingEntry] = useState(null);

  // Delete confirmation modal
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    entry: null,
    loading: false
  });

  useEffect(() => {
    let isMounted = true;
    async function init() {
      try {
        const bList = await dbGetBatches();
        if (!isMounted) return;
        setBatches(bList);

        const paramId = searchParams.get('batchId');
        const matched = paramId ? bList.find(b => b.id === paramId) : null;
        const active = bList.find(b => (b.status || '').toLowerCase() === 'active');
        const initialId = matched?.id || active?.id || bList[0]?.id || '';
        setSelectedBatchId(initialId);
      } catch (err) {
        console.error('Failed loading batches for finance page:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    init();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedBatchId) return;
    loadBatchFinanceData(selectedBatchId);

    const handleUpdated = (e) => {
      if (!e?.detail?.batchId || e.detail.batchId === selectedBatchId) {
        loadBatchFinanceData(selectedBatchId);
      }
    };
    window.addEventListener('kg_records_updated', handleUpdated);
    window.addEventListener('kg_sync_completed', handleUpdated);
    return () => {
      window.removeEventListener('kg_records_updated', handleUpdated);
      window.removeEventListener('kg_sync_completed', handleUpdated);
    };
  }, [selectedBatchId]);

  async function loadBatchFinanceData(batchId) {
    try {
      const [finList, allDispatches] = await Promise.all([
        dbGetBatchFinances(batchId),
        dbGetDispatches()
      ]);

      const sorted = [...(finList || [])].sort((a, b) =>
        (b.date || b.createdAt || '').localeCompare(a.date || a.createdAt || '')
      );
      setEntries(sorted);

      const batchDispatches = (allDispatches || []).filter(d => d && d.batchId === batchId);
      let weightSum = 0;
      for (const d of batchDispatches) {
        const setsRaw = d.boxSets || [];
        const sets = Array.isArray(setsRaw) ? setsRaw : Object.values(setsRaw || {});
        const loadedSets = sets.filter(s => Number(s?.loadedWeight) > 0 || Number(s?.totalChickenWeight) > 0);
        const setWeight = loadedSets.reduce((sum, s) => sum + Number(s?.totalChickenWeight || 0), 0);
        weightSum += setWeight > 0 ? setWeight : Number(d.totalWeight || d.netWeight || 0);
      }
      setDispatchedWeightKg(parseFloat(weightSum.toFixed(2)));
    } catch (err) {
      console.error('Failed loading finance data for batch:', err);
    }
  }

  const selectedBatch = batches.find(b => b.id === selectedBatchId) || null;
  const isCompletedBatch = (selectedBatch?.status || '').toLowerCase() === 'completed';

  const summary = useMemo(
    () => calculateBatchFinancialSummary(entries, dispatchedWeightKg),
    [entries, dispatchedWeightKg]
  );

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter(item => {
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!q) return true;
      const catLabel = getFinanceCategoryLabel(item.type, item.category, language).toLowerCase();
      return (
        catLabel.includes(q) ||
        String(item.category || '').toLowerCase().includes(q) ||
        String(item.notes || '').toLowerCase().includes(q) ||
        String(item.date || '').includes(q)
      );
    });
  }, [entries, typeFilter, search, language]);

  const handleBatchSelect = (batchId) => {
    setSelectedBatchId(batchId);
    setSuccessMsg('');
    setSearchParams(batchId ? { batchId } : {}, { replace: true });
  };

  const handleOpenAdd = (type) => {
    setEditingEntry(null);
    setModalDefaultType(type);
    setModalOpen(true);
  };

  const handleOpenEdit = (entry) => {
    setEditingEntry(entry);
    setModalDefaultType(entry.type || 'expense');
    setModalOpen(true);
  };

  const handleSaveEntry = async (payload) => {
    if (!selectedBatchId) return;
    const saved = await dbSaveBatchFinance(selectedBatchId, {
      ...payload,
      createdBy: payload.createdBy || userProfile?.name || 'User'
    });
    // Optimistically update local UI state immediately to avoid any flicker/race
    setEntries(prev => {
      const next = prev.filter(item => item && item.id !== saved.id);
      next.push(saved);
      return next.sort((a, b) =>
        (b.date || b.createdAt || '').localeCompare(a.date || a.createdAt || '')
      );
    });
    setSuccessMsg(
      language === 'ta'
        ? `${saved.type === 'income' ? 'வரவு' : 'செலவு'} (${formatINR(saved.amount)}) சேமிக்கப்பட்டது.`
        : `${saved.type === 'income' ? 'Income' : 'Expense'} of ${formatINR(saved.amount)} saved successfully.`
    );
    dbLogAuditEvent(
      editingEntry ? 'FINANCE_ENTRY_UPDATED' : 'FINANCE_ENTRY_ADDED',
      `${editingEntry ? 'Updated' : 'Added'} ${saved.type} (${formatINR(saved.amount, true)} - ${saved.category}) for batch ${selectedBatch?.batchNumber || selectedBatchId}`,
      userProfile?.name
    ).catch(() => {});
  };

  const handleConfirmDelete = async () => {
    if (!deleteModal.entry || !selectedBatchId) return;
    setDeleteModal(prev => ({ ...prev, loading: true }));
    try {
      const target = deleteModal.entry;
      await dbDeleteBatchFinance(selectedBatchId, target.id);
      setEntries(prev => prev.filter(item => item && item.id !== target.id));
      setSuccessMsg(
        language === 'ta' ? 'பதிவு நீக்கப்பட்டது.' : 'Financial entry deleted successfully.'
      );
      dbLogAuditEvent(
        'FINANCE_ENTRY_DELETED',
        `Deleted ${target.type} (${formatINR(target.amount, true)} - ${target.category}) for batch ${selectedBatch?.batchNumber || selectedBatchId}`,
        userProfile?.name
      ).catch(() => {});
    } finally {
      setDeleteModal({ isOpen: false, entry: null, loading: false });
    }
  };

  // Top category breakdown for quick insight
  const categoryBreakdown = useMemo(() => {
    const map = {};
    for (const item of entries) {
      if (typeFilter !== 'all' && item.type !== typeFilter) continue;
      const key = `${item.type}:${item.category}`;
      if (!map[key]) {
        map[key] = { key, type: item.type, category: item.category, total: 0, count: 0 };
      }
      map[key].total += Number(item.amount || 0);
      map[key].count += 1;
    }
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [entries, typeFilter]);

  if (loading) {
    return <LoadingSpinner message={language === 'ta' ? 'வரவு & செலவு ஏற்றப்படுகிறது...' : 'Loading Income & Expense...'} />;
  }

  const isLoss = summary.netProfit < 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-base sm:text-2xl font-black tracking-tight text-slate-900 truncate">
            {t('incomeAndExpense')}
          </h1>
          <p className="text-xs font-semibold text-slate-500 mt-0.5">
            {language === 'ta'
              ? 'தொகுதி வாரியான வரவு, செலவு, கிலோ விலை & இறுதி லாபக் கணக்கு'
              : 'Track batch income, expenses, price per kg & final earnings'}
          </p>
        </div>

        {selectedBatch && (
          <div className="grid grid-cols-2 gap-2.5 w-full md:flex md:w-auto md:items-center md:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenAdd('income')}
              className="inline-flex h-10 md:h-9.5 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 text-xs font-black text-white shadow-sm shadow-emerald-600/25 hover:from-emerald-700 hover:to-teal-700 active:scale-95 transition-all whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>{language === 'ta' ? 'வரவு சேர்க்க' : 'Add Income'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenAdd('expense')}
              className="inline-flex h-10 md:h-9.5 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-4 text-xs font-black text-white shadow-sm shadow-amber-500/25 hover:from-amber-600 hover:to-orange-600 active:scale-95 transition-all whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>{language === 'ta' ? 'செலவு சேர்க்க' : 'Add Expense'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Batch Selector Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/70">
            <Layers className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1 sm:max-w-sm">
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-0.5">
              {language === 'ta' ? 'தொகுதி தேர்வு' : 'Select Batch (All Statuses)'}
            </label>
            <CustomSelect
              value={selectedBatchId}
              onChange={(e) => handleBatchSelect(e.target.value)}
              options={batches.map(b => ({
                value: b.id,
                label: `${b.batchNumber} • ${b.batchName} (${b.status})`
              }))}
              className="w-full justify-between border-slate-200 bg-slate-50/70 py-1.5 px-3 text-xs font-extrabold text-slate-900"
            />
          </div>
        </div>

        {selectedBatch && (
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={selectedBatch.status}>{selectedBatch.status}</Badge>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-800">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>
                {isCompletedBatch
                  ? language === 'ta'
                    ? 'முடிந்த தொகுதி — வரவு/செலவு எப்போதும் சேர்க்கலாம்'
                    : 'Completed — edits allowed anytime'
                  : language === 'ta'
                    ? 'முடிந்த பிறகும் சேர்க்கலாம்'
                    : 'Flexible after completion'}
              </span>
            </span>
          </div>
        )}
      </div>

      {successMsg && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg('')}
            className="text-[11px] font-black text-emerald-700 hover:underline cursor-pointer"
          >
            {language === 'ta' ? 'மூடு' : 'Dismiss'}
          </button>
        </div>
      )}

      {!selectedBatch ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          <Wallet className="h-10 w-10 mx-auto text-slate-300 mb-2" />
          <p className="font-bold text-sm">
            {language === 'ta' ? 'தொகுதிகள் எதுவும் இல்லை.' : 'No batches found yet.'}
          </p>
        </div>
      ) : (
        <>
          {/* 4 Modern KPI Cards (2 x 2 on desktop) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <DashboardKpiCard
              eyebrow={language === 'ta' ? 'வருமானம்' : 'TOTAL REVENUE'}
              title={language === 'ta' ? 'மொத்த வரவு' : 'Total Income'}
              value={formatINR(summary.totalIncome)}
              unitLabel={language === 'ta' ? 'மொத்த விற்பனை & வரவு' : 'INCOME RECEIVED'}
              icon={TrendingUp}
              theme="emerald"
              statusPill={{
                text: `${summary.incomeCount} ${language === 'ta' ? 'பதிவுகள்' : (summary.incomeCount === 1 ? 'Entry' : 'Entries')}`,
                variant: summary.incomeCount > 0 ? 'good' : 'neutral'
              }}
              footerPill={language === 'ta' ? 'கோழி & பிற விற்பனை வரவு' : 'Bird sales & other income'}
              footerRight={summary.pricePerKg !== null ? `${formatINR(summary.pricePerKg, true)} / kg` : (language === 'ta' ? 'விற்பனை எடை இல்லை' : 'Awaiting dispatch kg')}
            />

            <DashboardKpiCard
              eyebrow={language === 'ta' ? 'செலவினம்' : 'TOTAL SPENDING'}
              title={language === 'ta' ? 'மொத்த செலவு' : 'Total Expense'}
              value={formatINR(summary.totalExpense)}
              unitLabel={language === 'ta' ? 'மொத்த தொகுதி செலவு' : 'EXPENSES RECORDED'}
              icon={TrendingDown}
              theme="amber"
              statusPill={{
                text: `${summary.expenseCount} ${language === 'ta' ? 'பதிவுகள்' : (summary.expenseCount === 1 ? 'Entry' : 'Entries')}`,
                variant: summary.expenseCount > 0 ? 'warn' : 'neutral'
              }}
              footerPill={language === 'ta' ? 'குஞ்சு, தீவனம், மருந்து & பிற' : 'Chicks, feed, med & farm costs'}
              footerRight={summary.expensePerKg !== null ? `${formatINR(summary.expensePerKg, true)} / kg` : '—'}
            />

            <DashboardKpiCard
              eyebrow={language === 'ta' ? 'சராசரி விற்பனை விலை' : 'REALIZED RATE'}
              title={language === 'ta' ? 'ஒரு கிலோ விலை' : 'Price Per Kg'}
              value={summary.pricePerKg !== null ? `${formatINR(summary.pricePerKg, true)}` : '—'}
              unitLabel={language === 'ta' ? '₹ / கிலோ (நிகர எடை)' : '₹ / KG (DISPATCHED NET WT)'}
              icon={Scale}
              theme="sky"
              statusPill={{
                text: summary.totalWeightKg > 0
                  ? `${summary.totalWeightKg.toLocaleString()} kg`
                  : language === 'ta' ? 'விற்பனை இல்லை' : 'No Dispatch Wt',
                variant: summary.totalWeightKg > 0 ? 'info' : 'neutral'
              }}
              footerPill={
                summary.pricePerKg !== null
                  ? (language === 'ta' ? 'வரவு ÷ விற்பனை எடை' : 'Total Income ÷ Dispatched kg')
                  : (language === 'ta' ? 'வரவு & எடை தேவை' : 'Needs income & dispatch kg')
              }
              footerRight={
                summary.expensePerKg !== null
                  ? (language === 'ta' ? `செலவு: ${formatINR(summary.expensePerKg, true)}/kg` : `Cost: ${formatINR(summary.expensePerKg, true)}/kg`)
                  : ''
              }
            />

            <DashboardKpiCard
              eyebrow={isLoss ? (language === 'ta' ? 'நிகர இழப்பு' : 'NET RESULT • LOSS') : (language === 'ta' ? 'இறுதி லாபம்' : 'FINAL NET EARNINGS')}
              title={isLoss ? (language === 'ta' ? 'தொகுதி இழப்பு' : 'Batch Net Loss') : (language === 'ta' ? 'இறுதி வருமானம்' : 'Final Profit Earned')}
              value={formatINR(summary.netProfit)}
              unitLabel={language === 'ta' ? 'வரவு − செலவு' : 'INCOME − EXPENSE'}
              icon={IndianRupee}
              theme={isLoss ? 'amber' : 'purple'}
              highlighted={!isLoss}
              badgeText={isLoss ? (language === 'ta' ? 'இழப்பு' : 'LOSS') : (language === 'ta' ? 'இறுதி' : 'NET')}
              statusPill={{
                text: summary.profitPerKg !== null
                  ? `${formatINR(summary.profitPerKg, true)} / kg`
                  : language === 'ta' ? 'தயார்' : 'Live Total',
                variant: isLoss ? 'danger' : (summary.netProfit > 0 ? 'good' : 'neutral')
              }}
              footerPill={
                summary.totalIncome > 0
                  ? `${language === 'ta' ? 'லாப விகிதம்' : 'Margin'}: ${((summary.netProfit / summary.totalIncome) * 100).toFixed(1)}%`
                  : (language === 'ta' ? 'வரவு சேர்த்து லாபம் காண்க' : 'Add income to compute margin')
              }
              footerRight={language === 'ta' ? `${selectedBatch.batchNumber}` : `${selectedBatch.batchNumber} • ${selectedBatch.status}`}
            />
          </div>

          {/* Ledger Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
            {/* Filter Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 p-4">
              <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 self-start">
                {[
                  { id: 'all', label: language === 'ta' ? 'அனைத்தும்' : 'All', count: entries.length },
                  { id: 'income', label: language === 'ta' ? 'வரவு' : 'Income', count: summary.incomeCount },
                  { id: 'expense', label: language === 'ta' ? 'செலவு' : 'Expense', count: summary.expenseCount }
                ].map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTypeFilter(tab.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all cursor-pointer flex items-center gap-1.5 ${
                      typeFilter === tab.id
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                      typeFilter === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                    }`}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={language === 'ta' ? 'வகை அல்லது குறிப்பு தேடு...' : 'Search category or notes...'}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs font-semibold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-hidden"
                />
              </div>
            </div>

            {/* Category Breakdown Pills */}
            {categoryBreakdown.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-b border-slate-100 bg-slate-50/60 px-4 py-2.5">
                {categoryBreakdown.map(cat => (
                  <span
                    key={cat.key}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                      cat.type === 'income'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    <span>{getFinanceCategoryLabel(cat.type, cat.category, language)}:</span>
                    <span className="font-black">{formatINR(cat.total)}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Mobile Card List */}
            <div className="sm:hidden divide-y divide-slate-100">
              {filteredEntries.length === 0 ? (
                <div className="p-8 text-center text-xs font-semibold text-slate-400">
                  {language === 'ta'
                    ? 'வரவு/செலவு பதிவுகள் இல்லை. மேலுள்ள "+ வரவு சேர்க்க" அல்லது "+ செலவு சேர்க்க" பொத்தானை அழுத்தவும்.'
                    : 'No entries yet. Use "+ Add Income" or "+ Add Expense" above to start tracking.'}
                </div>
              ) : (
                filteredEntries.map(item => {
                  const isIncome = item.type === 'income';
                  return (
                    <div key={item.id} className="p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                                isIncome ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {isIncome ? (language === 'ta' ? 'வரவு' : 'Income') : (language === 'ta' ? 'செலவு' : 'Expense')}
                            </span>
                            <span className="text-[11px] font-bold text-slate-500">{item.date}</span>
                          </div>
                          <p className="mt-1 text-xs font-black text-slate-900 truncate">
                            {getFinanceCategoryLabel(item.type, item.category, language)}
                          </p>
                          {item.notes && (
                            <p className="text-[11px] font-medium text-slate-500 mt-0.5">{item.notes}</p>
                          )}
                        </div>
                        <p className={`text-sm font-black shrink-0 ${isIncome ? 'text-emerald-700' : 'text-amber-800'}`}>
                          {isIncome ? '+' : '−'}{formatINR(item.amount)}
                        </p>
                      </div>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit className="h-3.5 w-3.5" />
                          <span>{language === 'ta' ? 'திருத்து' : 'Edit'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteModal({ isOpen: true, entry: item, loading: false })}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{language === 'ta' ? 'நீக்கு' : 'Delete'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-4">{language === 'ta' ? 'தேதி' : 'Date'}</th>
                    <th className="py-3 px-4">{language === 'ta' ? 'வகை' : 'Type'}</th>
                    <th className="py-3 px-4">{language === 'ta' ? 'பிரிவு' : 'Category'}</th>
                    <th className="py-3 px-4">{language === 'ta' ? 'குறிப்பு' : 'Notes'}</th>
                    <th className="py-3 px-4 text-right">{language === 'ta' ? 'தொகை' : 'Amount'}</th>
                    <th className="py-3 px-4 text-right">{language === 'ta' ? 'செயல்' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredEntries.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="py-10 text-center text-slate-400 font-semibold">
                        {language === 'ta'
                          ? 'வரவு/செலவு பதிவுகள் இல்லை. மேலுள்ள "+ வரவு சேர்க்க" அல்லது "+ செலவு சேர்க்க" பொத்தானை அழுத்தவும்.'
                          : 'No entries yet. Click "+ Add Income" or "+ Add Expense" above to start tracking.'}
                      </td>
                    </tr>
                  ) : (
                    filteredEntries.map(item => {
                      const isIncome = item.type === 'income';
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-bold text-slate-700 whitespace-nowrap">{item.date}</td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase ${
                                isIncome
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : 'border-amber-200 bg-amber-50 text-amber-800'
                              }`}
                            >
                              {isIncome ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                              <span>{isIncome ? (language === 'ta' ? 'வரவு' : 'Income') : (language === 'ta' ? 'செலவு' : 'Expense')}</span>
                            </span>
                          </td>
                          <td className="py-3 px-4 font-extrabold text-slate-900">
                            {getFinanceCategoryLabel(item.type, item.category, language)}
                          </td>
                          <td className="py-3 px-4 text-slate-500 max-w-xs truncate" title={item.notes || ''}>
                            {item.notes || '—'}
                          </td>
                          <td className={`py-3 px-4 text-right font-black whitespace-nowrap ${isIncome ? 'text-emerald-700' : 'text-amber-800'}`}>
                            {isIncome ? '+' : '−'}{formatINR(item.amount, !Number.isInteger(Number(item.amount)))}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(item)}
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                                title="Edit Entry"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteModal({ isOpen: true, entry: item, loading: false })}
                                className="rounded-lg border border-rose-200 bg-white p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                                title="Delete Entry"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Add / Edit Entry Modal */}
      <FinanceEntryModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveEntry}
        initialEntry={editingEntry}
        defaultType={modalDefaultType}
        batchLabel={selectedBatch?.batchNumber || ''}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteModal.isOpen}
        onClose={() => !deleteModal.loading && setDeleteModal({ isOpen: false, entry: null, loading: false })}
        onConfirm={handleConfirmDelete}
        title={language === 'ta' ? 'பதிவை நீக்கவா?' : 'Delete Financial Entry?'}
        message={
          deleteModal.entry
            ? `${deleteModal.entry.type === 'income' ? 'Income' : 'Expense'} of ${formatINR(deleteModal.entry.amount)} (${deleteModal.entry.category}) on ${deleteModal.entry.date} will be permanently deleted.`
            : ''
        }
        confirmText={language === 'ta' ? 'நீக்கு' : 'Delete'}
        cancelText={language === 'ta' ? 'ரத்து' : 'Cancel'}
        variant="rose"
        loading={deleteModal.loading}
      />
    </div>
  );
};
