import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { dbGetBatches, dbGetDailyRecords, dbGetCompanyTargets, dbGetDispatches, dbGetFeedArrivals, dbGetBatchFinances, dbSubscribeToBatches } from '../services/dbService';
import { calculateDayOfBatch, calculateActiveBatchFCR, calculateBatchFinancialSummary, formatINR } from '../utils/calculations';
import { getFinanceCategoryLabel } from '../constants/financeCategories';
import {
  ResponsiveContainer,
  AreaChart,
  BarChart,
  Area,
  Bar,
  Cell,
  ReferenceLine,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Line
} from 'recharts';
import { BarChart3, TrendingUp, TrendingDown, Wheat, Activity, Bird, Scale, Layers, RotateCw, Wallet, IndianRupee } from 'lucide-react';
import CustomSelect from '../components/common/CustomSelect';
import LoadingSpinner from '../components/common/LoadingSpinner';

const CustomTooltip = ({ active, payload, label, language }) => {
  if (active && payload && payload.length) {
    const dataItem = payload[0]?.payload;
    return (
      <div className="rounded-2xl border border-slate-700/60 bg-slate-900/95 p-3.5 shadow-xl backdrop-blur-md text-white text-xs space-y-1.5 min-w-[180px] z-50">
        <div className="font-black text-emerald-400 border-b border-slate-700/80 pb-1.5 flex items-center justify-between gap-2">
          <span>{label}</span>
          {dataItem?.date && (
            <span className="text-[10px] text-slate-400 font-semibold">{dataItem.date}</span>
          )}
        </div>
        <div className="space-y-1.5 pt-0.5">
          {payload.map((entry, idx) => (
            <div key={idx} className="flex items-center justify-between gap-3 text-[11px] font-bold">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color || entry.fill }} />
                <span>{entry.name}:</span>
              </span>
              <span className="text-white font-extrabold">
                {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
                {entry.name.toLowerCase().includes('weight') || entry.name.includes('எடை') ? ' கி' : entry.name.toLowerCase().includes('feed (g') || entry.name.includes('தீவனம் (கி') ? ' கி' : entry.name.toLowerCase().includes('kg') || entry.name.includes('கிலோ') ? ' கிலோ' : language === 'ta' ? '' : ' birds'}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

const FinanceTooltip = ({ active, payload, label, isPerKg = false, showCompanyContext = false, language }) => {
  if (active && payload && payload.length) {
    const dataItem = payload[0]?.payload;
    return (
      <div className="rounded-2xl border border-slate-700/60 bg-slate-900/95 p-3.5 shadow-xl backdrop-blur-md text-white text-xs space-y-1.5 min-w-[190px] z-50">
        <div className="font-black text-emerald-400 border-b border-slate-700/80 pb-1.5 flex items-center justify-between gap-2">
          <span>{label}</span>
          {dataItem?.batchName && dataItem.batchName !== label && (
            <span className="text-[10px] text-slate-400 font-semibold truncate">{dataItem.batchName}</span>
          )}
        </div>
        <div className="space-y-1 pt-0.5">
          {payload.map((entry, idx) => (
            <div key={idx} className="flex items-center justify-between gap-3 text-[11px] font-bold">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color || entry.fill }} />
                <span>{entry.name}:</span>
              </span>
              <span className={`font-extrabold ${Number(entry.value) < 0 ? 'text-rose-400' : 'text-white'}`}>
                {formatINR(entry.value, isPerKg)}{isPerKg ? ' / kg' : ''}
              </span>
            </div>
          ))}
          {showCompanyContext && dataItem && (
            <div className="border-t border-slate-700/70 pt-1.5 mt-1 space-y-0.5 text-[10px] text-slate-300">
              <div className="flex justify-between gap-3">
                <span>{language === 'ta' ? 'நிறுவன இறுதி தொகை:' : 'Company Final Amt:'}</span>
                <span className="font-bold text-white">{formatINR(dataItem.companyAmount || 0)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span>{language === 'ta' ? 'விற்பனை எடை:' : 'Dispatched Wt:'}</span>
                <span className="font-bold text-white">{Number(dataItem.totalDispatchedWeight || 0).toLocaleString()} kg</span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
  return null;
};

export const ReportsPage = () => {
  const { userProfile } = useAuth();
  const { language } = useLanguage();
  const [batches, setBatches] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [dailyRecords, setDailyRecords] = useState([]);
  const [targets, setTargets] = useState(null);
  const [dispatches, setDispatches] = useState([]);
  const [feedArrivals, setFeedArrivals] = useState([]);
  const [allDailyRecordsMap, setAllDailyRecordsMap] = useState({});
  const [allFeedArrivalsMap, setAllFeedArrivalsMap] = useState({});
  const [allFinancesMap, setAllFinancesMap] = useState({});
  const [viewMode, setViewMode] = useState('single'); // 'single' | 'comparison'
  const [reportSection, setReportSection] = useState('operations'); // 'operations' | 'finance'
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let isMounted = true;
    loadData(true);

    const handleDataUpdated = () => {
      if (isMounted) {
        loadData(false);
      }
    };

    const unsubscribe = dbSubscribeToBatches((updatedBatches) => {
      if (!isMounted) return;
      if (Array.isArray(updatedBatches) && updatedBatches.length > 0) {
        setBatches(updatedBatches);
      }
    });

    window.addEventListener('kg_records_updated', handleDataUpdated);
    window.addEventListener('kg_batches_updated', handleDataUpdated);
    window.addEventListener('kg_sync_completed', handleDataUpdated);

    return () => {
      isMounted = false;
      unsubscribe();
      window.removeEventListener('kg_records_updated', handleDataUpdated);
      window.removeEventListener('kg_batches_updated', handleDataUpdated);
      window.removeEventListener('kg_sync_completed', handleDataUpdated);
    };
  }, [userProfile]);

  useEffect(() => {
    if (selectedBatchId) {
      loadBatchRecords(selectedBatchId);
    }
  }, [selectedBatchId]);

  async function loadData(showSpinner = true) {
    try {
      if (showSpinner) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      const [bList, tObj, dList] = await Promise.all([
        dbGetBatches(),
        dbGetCompanyTargets(),
        dbGetDispatches()
      ]);

      const accessible = Array.isArray(bList) ? bList : [];
      setBatches(accessible);
      setTargets(tObj);
      setDispatches(Array.isArray(dList) ? dList : []);

      // Preload daily records, feed arrivals, and finances for all batches
      const dailyMap = {};
      const feedMap = {};
      const financeMap = {};
      await Promise.all(
        accessible.map(async (b) => {
          try {
            const [m, f, fin] = await Promise.all([
              dbGetDailyRecords(b.id),
              dbGetFeedArrivals(b.id),
              dbGetBatchFinances(b.id)
            ]);
            dailyMap[b.id] = Object.values(m || {}).sort((x, y) => (x?.recordDate || '').localeCompare(y?.recordDate || ''));
            feedMap[b.id] = Array.isArray(f) ? f : [];
            financeMap[b.id] = Array.isArray(fin) ? fin : [];
          } catch (_batchErr) {
            dailyMap[b.id] = [];
            feedMap[b.id] = [];
            financeMap[b.id] = [];
          }
        })
      );
      setAllDailyRecordsMap(dailyMap);
      setAllFeedArrivalsMap(feedMap);
      setAllFinancesMap(financeMap);

      if (accessible.length > 0) {
        setSelectedBatchId(prev => {
          const activeBatch = accessible.find(b => (b.status || '').toLowerCase() === 'active');
          const fallback = activeBatch ? activeBatch.id : accessible[0].id;
          const targetId = (prev && accessible.some(b => b.id === prev)) ? prev : fallback;
          setDailyRecords(dailyMap[targetId] || []);
          setFeedArrivals(feedMap[targetId] || []);
          return targetId;
        });
      }
    } catch (err) {
      console.error('Failed loading report data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  async function loadBatchRecords(bId) {
    try {
      const [map, fList, finList] = await Promise.all([
        dbGetDailyRecords(bId),
        dbGetFeedArrivals(bId),
        dbGetBatchFinances(bId)
      ]);
      const sortedRecs = Object.values(map || {}).sort((a, b) => (a?.recordDate || '').localeCompare(b?.recordDate || ''));
      const feeds = Array.isArray(fList) ? fList : [];
      const finances = Array.isArray(finList) ? finList : [];
      setDailyRecords(sortedRecs);
      setFeedArrivals(feeds);
      setAllDailyRecordsMap(prev => ({ ...prev, [bId]: sortedRecs }));
      setAllFeedArrivalsMap(prev => ({ ...prev, [bId]: feeds }));
      setAllFinancesMap(prev => ({ ...prev, [bId]: finances }));
    } catch (err) {
      console.error('Failed loading daily records for reports:', err);
    }
  }

  const selectedBatch = batches.find(b => b.id === selectedBatchId);

  if (loading) return <LoadingSpinner message={language === 'ta' ? 'அறிக்கைகள் & பகுப்பாய்வு ஏற்றப்படுகிறது...' : 'Loading Analytics & Reports...'} />;

  // Prepare chart dataset for selected batch
  const chartData = dailyRecords.map((r) => {
    const dayIdx = selectedBatch ? calculateDayOfBatch(selectedBatch.chickArrivalDate, r.recordDate, selectedBatch.startDate) : 1;
    const targetWeight = targets?.averageWeight?.[dayIdx] || 0;
    const targetFeed = targets?.feedConsumption?.[dayIdx] || 0;
    const actualFeedGramPerBird = r.remainingChickCount > 0 ? Math.round(((r.feedConsumption || 0) * 1000) / r.remainingChickCount) : 0;

    return {
      date: r.recordDate,
      day: language === 'ta' ? `நாள் ${dayIdx}` : `Day ${dayIdx}`,
      mortality: r.mortalityCount || 0,
      remaining: r.remainingChickCount || 0,
      actualWeight: r.averageWeight || 0,
      targetWeight,
      actualFeedGramPerBird,
      targetFeed,
      feedConsumptionKg: r.feedConsumption || 0,
      feedType: r.feedType
    };
  });

  // Calculate Batch Stat Summary for Selected Batch
  const isBatchDone = (selectedBatch?.status || '').toLowerCase() === 'completed';
  const totalMortality = dailyRecords.reduce((sum, r) => sum + (r.mortalityCount || 0), 0);
  const latestRecord = dailyRecords.length > 0 ? dailyRecords[dailyRecords.length - 1] : null;

  // Dispatches calculations for selected batch
  const batchDispatches = dispatches.filter(d => d.batchId === selectedBatchId);
  const totalDispatchedBirds = batchDispatches.reduce((acc, d) => {
    const setsRaw = d.boxSets || [];
    const sets = Array.isArray(setsRaw) ? setsRaw : Object.values(setsRaw);
    const loadedSets = sets.filter(s => Number(s.loadedWeight) > 0 || Number(s.totalChickenWeight) > 0);
    const setBirds = loadedSets.reduce((sum, s) => sum + Number(s.chickenCount || 0), 0);
    return acc + (setBirds > 0 ? setBirds : Number(d.birdsCount || d.totalBirds || 0));
  }, 0);

  const batchLiveBirds = selectedBatch?.remainingChickCount !== undefined
    ? Number(selectedBatch.remainingChickCount)
    : Math.max(0, (Number(selectedBatch?.initialChickCount) || 0) - totalMortality - totalDispatchedBirds);

  const totalDispatchedWeight = batchDispatches.reduce((acc, d) => {
    const setsRaw = d.boxSets || [];
    const sets = Array.isArray(setsRaw) ? setsRaw : Object.values(setsRaw);
    const loadedSets = sets.filter(s => Number(s.loadedWeight) > 0 || Number(s.totalChickenWeight) > 0);
    const setWeight = loadedSets.reduce((sum, s) => sum + Number(s.totalChickenWeight || 0), 0);
    return acc + (setWeight > 0 ? setWeight : Number(d.totalWeight || d.netWeight || 0));
  }, 0);

  // Capped net feed consumed bags (Farmer Dashboard logic)
  const totalFeedArrivedBags = feedArrivals.reduce((acc, f) => {
    const isReturn = f.transactionType === 'Return';
    const totalKg = Number(f.quantityReceivedKg ?? f.quantityReceived ?? ((Number(f.bagsReceived || 0) * 70) + Number(f.additionalKg || 0)));
    const bags = totalKg / 70;
    return isReturn ? acc - bags : acc + bags;
  }, 0);
  const netArrivedBags = Math.max(0, totalFeedArrivedBags);
  const hasReturns = feedArrivals.some(f => f.transactionType === 'Return');

  const rawConsumedBags = dailyRecords.reduce((sum, r) => {
    const bags = r.feedConsumptionBags || (r.feedConsumption ? r.feedConsumption / 70 : 0);
    return sum + Number(bags || 0);
  }, 0);

  const totalFeedBagsVal = (hasReturns || isBatchDone) && netArrivedBags > 0
    ? Math.min(rawConsumedBags, netArrivedBags)
    : rawConsumedBags;
  const totalFeedBags = totalFeedBagsVal.toFixed(1);
  const totalFeedKg = Math.round(totalFeedBagsVal * 70);

  const dispatchedAvgWeightGrams = totalDispatchedBirds > 0
    ? Math.round((totalDispatchedWeight / totalDispatchedBirds) * 1000)
    : (latestRecord ? Number(latestRecord.averageWeight || 0) : 0);

  const displayAvgWeightVal = (isBatchDone || totalDispatchedBirds > 0) && dispatchedAvgWeightGrams > 0
    ? dispatchedAvgWeightGrams
    : (latestRecord?.averageWeight || 0);

  const displayLiveBirdsVal = isBatchDone
    ? (totalDispatchedBirds > 0 ? totalDispatchedBirds : batchLiveBirds)
    : batchLiveBirds;

  const displayLiveBirdsLabel = isBatchDone
    ? (language === 'ta' ? 'விற்பனை கோழிகள்' : 'DISPATCHED BIRDS')
    : (language === 'ta' ? 'உயிருள்ள கோழிகள்' : 'LIVE FLOCK');

  const displayAvgWeightLabel = isBatchDone || totalDispatchedBirds > 0
    ? (language === 'ta' ? 'அனுப்பப்பட்ட சராசரி எடை' : 'DISPATCHED AVG WT')
    : (language === 'ta' ? 'சராசரி எடை' : 'LATEST AVG WT');

  // Compute Multi-Batch Summaries for Comparison Section
  const batchSummaries = batches.map(b => {
    const bDispatches = dispatches.filter(d => d.batchId === b.id);
    const bDispatchedBirds = bDispatches.reduce((acc, d) => {
      const setsRaw = d.boxSets || [];
      const sets = Array.isArray(setsRaw) ? setsRaw : Object.values(setsRaw);
      const loadedSets = sets.filter(s => Number(s.loadedWeight) > 0 || Number(s.totalChickenWeight) > 0);
      const setBirds = loadedSets.reduce((sum, s) => sum + Number(s.chickenCount || 0), 0);
      return acc + (setBirds > 0 ? setBirds : Number(d.birdsCount || d.totalBirds || 0));
    }, 0);

    const bDispatchedWeight = bDispatches.reduce((acc, d) => {
      const setsRaw = d.boxSets || [];
      const sets = Array.isArray(setsRaw) ? setsRaw : Object.values(setsRaw);
      const loadedSets = sets.filter(s => Number(s.loadedWeight) > 0 || Number(s.totalChickenWeight) > 0);
      const setWeight = loadedSets.reduce((sum, s) => sum + Number(s.totalChickenWeight || 0), 0);
      return acc + (setWeight > 0 ? setWeight : Number(d.totalWeight || d.netWeight || 0));
    }, 0);

    const bDailyRecs = allDailyRecordsMap[b.id] || [];
    const bFeedArr = allFeedArrivalsMap[b.id] || [];
    const bFinEntries = allFinancesMap[b.id] || [];
    const bFin = calculateBatchFinancialSummary(bFinEntries, bDispatchedWeight);

    const bMortality = bDailyRecs.reduce((sum, r) => sum + (r.mortalityCount || 0), 0);
    const initialChicks = Number(b.initialChickCount || 0);
    const mortRate = initialChicks > 0 ? parseFloat(((bMortality / initialChicks) * 100).toFixed(2)) : 0;

    const bLatestRec = bDailyRecs.length > 0 ? bDailyRecs[bDailyRecs.length - 1] : null;
    const liveBirds = b.remainingChickCount !== undefined ? Number(b.remainingChickCount) : (bLatestRec?.remainingChickCount ?? initialChicks);

    const bArrivedBags = bFeedArr.reduce((acc, f) => {
      const isReturn = f.transactionType === 'Return';
      const totalKg = Number(f.quantityReceivedKg ?? f.quantityReceived ?? ((Number(f.bagsReceived || 0) * 70) + Number(f.additionalKg || 0)));
      const bags = totalKg / 70;
      return isReturn ? acc - bags : acc + bags;
    }, 0);
    const bNetArrivedBags = Math.max(0, bArrivedBags);
    const bHasReturns = bFeedArr.some(f => f.transactionType === 'Return');

    const bRawConsumedBags = bDailyRecs.reduce((sum, r) => {
      const bags = r.feedConsumptionBags || (r.feedConsumption ? r.feedConsumption / 70 : 0);
      return sum + Number(bags || 0);
    }, 0);

    const bDone = (b.status || '').toLowerCase() === 'completed';
    const bConsumedBagsVal = (bHasReturns || bDone) && bNetArrivedBags > 0
      ? Math.min(bRawConsumedBags, bNetArrivedBags)
      : bRawConsumedBags;

    const bFeedBags = parseFloat(bConsumedBagsVal.toFixed(1));
    const bFeedKg = Math.round(bConsumedBagsVal * 70);

    const bDispatchedAvgGrams = bDispatchedBirds > 0
      ? Math.round((bDispatchedWeight / bDispatchedBirds) * 1000)
      : (bLatestRec ? Number(bLatestRec.averageWeight || 0) : 0);

    const bAvgWeightGrams = (bDone || bDispatchedBirds > 0) && bDispatchedAvgGrams > 0
      ? bDispatchedAvgGrams
      : (bLatestRec?.averageWeight || 0);

    const fcrVal = calculateActiveBatchFCR(
      bFeedKg,
      bAvgWeightGrams,
      liveBirds,
      bDispatchedWeight,
      bDone
    );
    const fcr = fcrVal ? parseFloat(fcrVal.toFixed(2)) : null;

    return {
      id: b.id,
      batchNumber: b.batchNumber,
      batchName: b.batchName || b.batchNumber,
      status: b.status || 'Active',
      initialChicks,
      totalDispatchedBirds: bDispatchedBirds,
      remainingLiveBirds: liveBirds,
      totalMortality: bMortality,
      mortalityRate: mortRate,
      totalFeedBags: bFeedBags,
      totalFeedKg: bFeedKg,
      avgWeightGrams: bAvgWeightGrams,
      totalDispatchedWeight: parseFloat(bDispatchedWeight.toFixed(2)),
      fcr: fcr || 0,
      totalIncome: bFin.totalIncome,
      totalExpense: bFin.totalExpense,
      companyAmount: bFin.companyAmount,
      netProfit: bFin.netProfit,
      companyPricePerKg: bFin.companyPricePerKg ?? 0,
      hasCompanyPrice: bFin.companyPricePerKg !== null,
      profitPerKg: bFin.profitPerKg ?? 0,
      hasProfitPerKg: bFin.profitPerKg !== null
    };
  });

  // Selected batch financial summary for Single-Batch view
  const selectedBatchFinance = calculateBatchFinancialSummary(
    allFinancesMap[selectedBatchId] || [],
    totalDispatchedWeight
  );

  // Combined Totals Across All Batches for Comparison View KPI Cards
  const overallIncome = parseFloat(batchSummaries.reduce((sum, b) => sum + b.totalIncome, 0).toFixed(2));
  const overallExpense = parseFloat(batchSummaries.reduce((sum, b) => sum + b.totalExpense, 0).toFixed(2));
  const overallProfit = parseFloat(batchSummaries.reduce((sum, b) => sum + b.netProfit, 0).toFixed(2));
  const overallCompanyAmount = parseFloat(batchSummaries.reduce((sum, b) => sum + b.companyAmount, 0).toFixed(2));
  const overallCompanyWeight = batchSummaries.reduce((sum, b) => sum + (b.companyAmount > 0 ? b.totalDispatchedWeight : 0), 0);
  const overallCompanyPricePerKg = overallCompanyWeight > 0 ? parseFloat((overallCompanyAmount / overallCompanyWeight).toFixed(2)) : null;
  const overallProfitWeight = batchSummaries.reduce((sum, b) => sum + ((b.totalIncome > 0 || b.totalExpense > 0) ? b.totalDispatchedWeight : 0), 0);
  const overallProfitPerKg = overallProfitWeight > 0 ? parseFloat((overallProfit / overallProfitWeight).toFixed(2)) : null;

  const summaryTotals = {
    initialChicks: batchSummaries.reduce((sum, b) => sum + b.initialChicks, 0),
    dispatchedBirds: batchSummaries.reduce((sum, b) => sum + b.totalDispatchedBirds, 0),
    liveBirds: batchSummaries.reduce((sum, b) => sum + b.remainingLiveBirds, 0),
    mortality: batchSummaries.reduce((sum, b) => sum + b.totalMortality, 0),
    feedBags: parseFloat(batchSummaries.reduce((sum, b) => sum + b.totalFeedBags, 0).toFixed(1)),
    feedKg: batchSummaries.reduce((sum, b) => sum + b.totalFeedKg, 0),
    dispatchedWeight: parseFloat(batchSummaries.reduce((sum, b) => sum + b.totalDispatchedWeight, 0).toFixed(2)),
    overallIncome,
    overallExpense,
    overallProfit,
    overallCompanyAmount,
    overallCompanyPricePerKg,
    overallProfitPerKg
  };

  const overallBirdsVal = summaryTotals.dispatchedBirds > 0 ? summaryTotals.dispatchedBirds : summaryTotals.liveBirds;

  // Selected batch expense breakdown by category
  const selectedExpenseMap = {};
  for (const item of (allFinancesMap[selectedBatchId] || [])) {
    if (!item || item.type !== 'expense') continue;
    const label = getFinanceCategoryLabel('expense', item.category, language);
    selectedExpenseMap[label] = (selectedExpenseMap[label] || 0) + Number(item.amount || 0);
  }
  const selectedBatchExpenseCategories = Object.entries(selectedExpenseMap)
    .map(([category, amount]) => ({ category, amount: parseFloat(amount.toFixed(2)) }))
    .sort((a, b) => b.amount - a.amount);

  // Reusable 5 Financial Comparison Graphs Grid (shown in BOTH Single Batch & Batch Comparison Income & Expense views)
  const financialComparisonCharts = (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Finance Chart 1: Company Price / Kg (Final Amount Given by Company ONLY) */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-sky-100 p-2 text-sky-700">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                {language === 'ta' ? 'நிறுவன கிலோ விலை ஒப்பீடு (₹/kg)' : 'Company Price / Kg Comparison'}
              </h3>
              <p className="text-[11px] font-semibold text-slate-400">
                {language === 'ta'
                  ? 'நிறுவனம் வழங்கிய இறுதி தொகை ÷ விற்பனை எடை'
                  : 'Final Amount Given by Company ÷ dispatched net kg'}
              </p>
            </div>
          </div>
          <span className="rounded-xl px-2.5 py-1 text-xs font-black text-sky-700 bg-sky-50 border border-sky-100 shrink-0">
            ₹/kg
          </span>
        </div>
        <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={batchSummaries} margin={{ top: 10, right: 10, left: -5, bottom: 0 }} style={{ outline: 'none' }}>
              <defs>
                <linearGradient id="companyRateGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0ea5e9" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#0369a1" stopOpacity={0.7} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
              <XAxis dataKey="batchNumber" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} />
              <Tooltip content={<FinanceTooltip isPerKg showCompanyContext language={language} />} />
              <Bar dataKey="companyPricePerKg" fill="url(#companyRateGrad)" name={language === 'ta' ? 'கிலோ விலை' : 'Company Price'} radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Finance Chart 2: Profit / Kg Comparison */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-cyan-100 p-2 text-cyan-800">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                {language === 'ta' ? 'ஒரு கிலோ லாப ஒப்பீடு (₹/kg)' : 'Profit / Kg Comparison'}
              </h3>
              <p className="text-[11px] font-semibold text-slate-400">
                {language === 'ta'
                  ? 'தொகுதி வாரியான ஒரு கிலோ நிகர லாபம் / இழப்பு'
                  : 'Net profit (or loss) earned per dispatched kg'}
              </p>
            </div>
          </div>
          <span className="rounded-xl px-2.5 py-1 text-xs font-black text-cyan-800 bg-cyan-50 border border-cyan-100 shrink-0">
            ₹/kg
          </span>
        </div>
        <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={batchSummaries} margin={{ top: 10, right: 10, left: -5, bottom: 0 }} style={{ outline: 'none' }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
              <XAxis dataKey="batchNumber" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} />
              <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="3 3" />
              <Tooltip content={<FinanceTooltip isPerKg language={language} />} />
              <Bar dataKey="profitPerKg" name={language === 'ta' ? 'கிலோ லாபம்' : 'Profit / Kg'} radius={[6, 6, 0, 0]} maxBarSize={36}>
                {batchSummaries.map((entry, idx) => (
                  <Cell key={`ppk-${idx}`} fill={entry.profitPerKg < 0 ? '#e11d48' : '#0891b2'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Finance Chart 3: Total Income Comparison */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-emerald-100 p-2 text-emerald-700">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                {language === 'ta' ? 'மொத்த வரவு ஒப்பீடு (₹)' : 'Total Income Comparison'}
              </h3>
              <p className="text-[11px] font-semibold text-slate-400">
                {language === 'ta' ? 'அனைத்து வரவுப் பிரிவுகளும் சேர்த்து' : 'Total income recorded per batch (all categories)'}
              </p>
            </div>
          </div>
          <span className="rounded-xl px-2.5 py-1 text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-100 shrink-0">
            ₹
          </span>
        </div>
        <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={batchSummaries} margin={{ top: 10, right: 10, left: 5, bottom: 0 }} style={{ outline: 'none' }}>
              <defs>
                <linearGradient id="incomeCompareGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#047857" stopOpacity={0.7} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
              <XAxis dataKey="batchNumber" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
              <Tooltip content={<FinanceTooltip language={language} />} />
              <Bar dataKey="totalIncome" fill="url(#incomeCompareGrad)" name={language === 'ta' ? 'மொத்த வரவு' : 'Total Income'} radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Finance Chart 4: Total Expense Comparison */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-amber-100 p-2 text-amber-800">
              <TrendingDown className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                {language === 'ta' ? 'மொத்த செலவு ஒப்பீடு (₹)' : 'Total Expense Comparison'}
              </h3>
              <p className="text-[11px] font-semibold text-slate-400">
                {language === 'ta' ? 'தொகுதி வாரியான மொத்த செலவு' : 'Total expenses recorded per batch (all categories)'}
              </p>
            </div>
          </div>
          <span className="rounded-xl px-2.5 py-1 text-xs font-black text-amber-800 bg-amber-50 border border-amber-100 shrink-0">
            ₹
          </span>
        </div>
        <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={batchSummaries} margin={{ top: 10, right: 10, left: 5, bottom: 0 }} style={{ outline: 'none' }}>
              <defs>
                <linearGradient id="expenseCompareGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#c2410c" stopOpacity={0.7} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
              <XAxis dataKey="batchNumber" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
              <Tooltip content={<FinanceTooltip language={language} />} />
              <Bar dataKey="totalExpense" fill="url(#expenseCompareGrad)" name={language === 'ta' ? 'மொத்த செலவு' : 'Total Expense'} radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Finance Chart 5: Final Profit / Loss Comparison (Full Width) */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4 lg:col-span-2">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-purple-100 p-2 text-purple-700">
              <IndianRupee className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                {language === 'ta' ? 'நம் நிகர லாப ஒப்பீடு (₹)' : 'Our Final Profit Comparison'}
              </h3>
              <p className="text-[11px] font-semibold text-slate-400">
                {language === 'ta'
                  ? 'மொத்த வரவு − மொத்த செலவு (தொகுதி வாரியாக)'
                  : 'Final net profit earned (or loss) per batch — Income − Expense'}
              </p>
            </div>
          </div>
          <span className="rounded-xl px-2.5 py-1 text-xs font-black text-purple-700 bg-purple-50 border border-purple-100 shrink-0">
            ₹ {language === 'ta' ? 'லாபம்' : 'Net'}
          </span>
        </div>
        <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={batchSummaries} margin={{ top: 10, right: 10, left: 5, bottom: 0 }} style={{ outline: 'none' }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
              <XAxis dataKey="batchNumber" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
              <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="3 3" />
              <Tooltip content={<FinanceTooltip language={language} />} />
              <Bar dataKey="netProfit" name={language === 'ta' ? 'நிகர லாபம்' : 'Final Profit'} radius={[6, 6, 0, 0]} maxBarSize={42}>
                {batchSummaries.map((entry, idx) => (
                  <Cell key={`prof-${idx}`} fill={entry.netProfit < 0 ? '#e11d48' : '#7c3aed'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header Bar */}
      <div className="space-y-3.5 border-b border-slate-200/80 pb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-emerald-100 p-2 text-emerald-800 shrink-0">
              <TrendingUp className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight">
              {language === 'ta' ? 'அறிக்கைகள் & பகுப்பாய்வு' : 'Reports & Analytics'}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => loadData(false)}
            disabled={refreshing || loading}
            title={language === 'ta' ? 'புதுப்பி' : 'Refresh'}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 transition active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            <RotateCw className={`h-3.5 w-3.5 text-emerald-600 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{language === 'ta' ? 'புதுப்பி' : 'Refresh'}</span>
          </button>
        </div>

        {/* View Toggle Buttons - Full Width */}
        <div className="grid grid-cols-2 w-full rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setViewMode('single')}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 text-xs sm:text-sm font-extrabold transition-all text-center ${
              viewMode === 'single'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>{language === 'ta' ? 'ஒற்றைத் தொகுதி' : 'Single Batch'}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('comparison')}
            className={`flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 text-xs sm:text-sm font-extrabold transition-all text-center ${
              viewMode === 'comparison'
                ? 'bg-white text-emerald-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>{language === 'ta' ? 'தொகுதி ஒப்பீடு' : 'Batch Comparison'}</span>
          </button>
        </div>

        {/* Section Toggle Buttons - Farm Operations vs Income & Expense */}
        <div className="grid grid-cols-2 w-full rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setReportSection('operations')}
            className={`flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs sm:text-sm font-extrabold transition-all text-center cursor-pointer ${
              reportSection === 'operations'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Activity className="h-4 w-4 shrink-0" />
            <span>{language === 'ta' ? 'பண்ணை செயல்திறன்' : 'Flock & Performance'}</span>
          </button>
          <button
            type="button"
            onClick={() => setReportSection('finance')}
            className={`flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs sm:text-sm font-extrabold transition-all text-center cursor-pointer ${
              reportSection === 'finance'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Wallet className="h-4 w-4 shrink-0" />
            <span>{language === 'ta' ? 'வரவு & செலவு' : 'Income & Expense'}</span>
          </button>
        </div>

        {/* Batch Selector Dropdown (Visible only in Single Batch mode) */}
        {viewMode === 'single' && selectedBatch && (
          <div className="w-full">
            <CustomSelect
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              options={batches.map((b) => ({
                value: b.id,
                label: `${b.batchNumber} - ${b.batchName}`,
              }))}
            />
          </div>
        )}
      </div>

      {/* VIEW 1: SINGLE BATCH ANALYTICS */}
      {viewMode === 'single' && (
        <div className="space-y-6">
          {reportSection === 'finance' ? (
            <div className="space-y-6">
              {/* Selected Batch Financial KPI Cards */}
              <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                <div className="rounded-2xl border border-sky-200/80 bg-gradient-to-b from-sky-50/70 to-white p-4 shadow-2xs min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-sky-700 truncate">
                      {language === 'ta' ? 'நிறுவன கிலோ விலை' : 'COMPANY PRICE / KG'}
                    </span>
                    <Scale className="h-4 w-4 text-sky-600 shrink-0" />
                  </div>
                  <p className="mt-2 text-2xl font-black text-slate-900 truncate">
                    {selectedBatchFinance.companyPricePerKg !== null ? formatINR(selectedBatchFinance.companyPricePerKg, true) : '—'}
                  </p>
                  <span className="text-[10px] font-semibold text-slate-500 block truncate">
                    {language === 'ta' ? 'இறுதி தொகை ÷ விற்பனை எடை' : 'Final company amt ÷ dispatched kg'}
                  </span>
                </div>

                <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-b from-emerald-50/70 to-white p-4 shadow-2xs min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-emerald-700 truncate">
                      {language === 'ta' ? 'மொத்த வரவு' : 'TOTAL INCOME'}
                    </span>
                    <TrendingUp className="h-4 w-4 text-emerald-600 shrink-0" />
                  </div>
                  <p className="mt-2 text-2xl font-black text-emerald-800 truncate">
                    {formatINR(selectedBatchFinance.totalIncome)}
                  </p>
                  <span className="text-[10px] font-semibold text-slate-500 block truncate">
                    {selectedBatchFinance.incomeCount} {language === 'ta' ? 'பதிவுகள்' : (selectedBatchFinance.incomeCount === 1 ? 'entry' : 'entries')}
                  </span>
                </div>

                <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-b from-amber-50/70 to-white p-4 shadow-2xs min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-amber-700 truncate">
                      {language === 'ta' ? 'மொத்த செலவு' : 'TOTAL EXPENSE'}
                    </span>
                    <TrendingDown className="h-4 w-4 text-amber-600 shrink-0" />
                  </div>
                  <p className="mt-2 text-2xl font-black text-amber-900 truncate">
                    {formatINR(selectedBatchFinance.totalExpense)}
                  </p>
                  <span className="text-[10px] font-semibold text-slate-500 block truncate">
                    {selectedBatchFinance.expenseCount} {language === 'ta' ? 'பதிவுகள்' : (selectedBatchFinance.expenseCount === 1 ? 'entry' : 'entries')}
                  </span>
                </div>

                <div className={`rounded-2xl border p-4 shadow-2xs min-w-0 ${selectedBatchFinance.netProfit < 0 ? 'border-rose-200 bg-gradient-to-b from-rose-50/80 to-white' : 'border-purple-200 bg-gradient-to-b from-purple-50/80 to-white'}`}>
                  <div className="flex items-center justify-between gap-1">
                    <span className={`text-[10px] sm:text-xs font-black uppercase tracking-wider truncate ${selectedBatchFinance.netProfit < 0 ? 'text-rose-700' : 'text-purple-700'}`}>
                      {selectedBatchFinance.netProfit < 0 ? (language === 'ta' ? 'நிகர இழப்பு' : 'NET LOSS') : (language === 'ta' ? 'நிகர லாபம்' : 'OUR PROFIT')}
                    </span>
                    <IndianRupee className={`h-4 w-4 shrink-0 ${selectedBatchFinance.netProfit < 0 ? 'text-rose-600' : 'text-purple-600'}`} />
                  </div>
                  <p className={`mt-2 text-2xl font-black truncate ${selectedBatchFinance.netProfit < 0 ? 'text-rose-700' : 'text-purple-900'}`}>
                    {formatINR(selectedBatchFinance.netProfit)}
                  </p>
                  <span className="text-[10px] font-semibold text-slate-500 block truncate">
                    {selectedBatchFinance.profitPerKg !== null ? `${formatINR(selectedBatchFinance.profitPerKg, true)} / kg` : (language === 'ta' ? 'வரவு − செலவு' : 'Income − Expense')}
                  </span>
                </div>
              </div>

              {/* Selected Batch Financial Breakdown Charts */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Single Batch Income vs Expense vs Profit Chart */}
                <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="rounded-xl bg-emerald-100 p-2 text-emerald-700">
                        <Wallet className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                          {language === 'ta'
                            ? `வரவு, செலவு & லாபம் (${selectedBatch?.batchNumber})`
                            : `Income, Expense & Profit (${selectedBatch?.batchNumber})`}
                        </h2>
                        <p className="text-[11px] font-semibold text-slate-400">
                          {language === 'ta'
                            ? `நிறுவன இறுதி தொகை: ${formatINR(selectedBatchFinance.companyAmount)} | விற்பனை எடை: ${selectedBatchFinance.totalWeightKg.toLocaleString()} kg`
                            : `Company Final Amt: ${formatINR(selectedBatchFinance.companyAmount)} | Dispatched: ${selectedBatchFinance.totalWeightKg.toLocaleString()} kg`}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-xl bg-emerald-50 border border-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-800">
                      ₹
                    </span>
                  </div>
                  <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={[
                          { label: language === 'ta' ? 'மொத்த வரவு' : 'Total Income', amount: selectedBatchFinance.totalIncome },
                          { label: language === 'ta' ? 'மொத்த செலவு' : 'Total Expense', amount: selectedBatchFinance.totalExpense },
                          { label: language === 'ta' ? 'நிகர லாபம்' : 'Final Profit', amount: selectedBatchFinance.netProfit }
                        ]}
                        margin={{ top: 10, right: 16, left: 8, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
                        <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569', fontWeight: 700 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                        <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="3 3" />
                        <Tooltip content={<FinanceTooltip language={language} />} />
                        <Bar dataKey="amount" name={language === 'ta' ? 'தொகை' : 'Amount'} radius={[8, 8, 0, 0]} maxBarSize={68}>
                          <Cell fill="#10b981" />
                          <Cell fill="#f59e0b" />
                          <Cell fill={selectedBatchFinance.netProfit < 0 ? '#e11d48' : '#7c3aed'} />
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Single Batch Expense Breakdown by Category */}
                <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="rounded-xl bg-amber-100 p-2 text-amber-800">
                        <TrendingDown className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                          {language === 'ta'
                            ? `செலவு பிரிவு விவரம் (${selectedBatch?.batchNumber})`
                            : `Expense by Category (${selectedBatch?.batchNumber})`}
                        </h2>
                        <p className="text-[11px] font-semibold text-slate-400">
                          {language === 'ta' ? 'பிரிவு வாரியாக செலவு தொகை' : 'Spending breakdown across categories'}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-xl bg-amber-50 border border-amber-100 px-2.5 py-1 text-xs font-black text-amber-800">
                      ₹
                    </span>
                  </div>
                  {selectedBatchExpenseCategories.length === 0 ? (
                    <div className="flex h-72 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-400">
                      {language === 'ta' ? 'செலவு பதிவுகள் இல்லை.' : 'No expense entries recorded for this batch yet.'}
                    </div>
                  ) : (
                    <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={selectedBatchExpenseCategories} margin={{ top: 10, right: 16, left: 8, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
                          <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#475569', fontWeight: 700 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                          <Tooltip content={<FinanceTooltip language={language} />} />
                          <Bar dataKey="amount" fill="#f59e0b" name={language === 'ta' ? 'செலவு' : 'Expense'} radius={[8, 8, 0, 0]} maxBarSize={52} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : chartData.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-400 font-medium text-xs">
              {language === 'ta' ? 'பகுப்பாய்வு வரைபடங்களைக் காட்ட இந்தத் தொகுதிக்கு பதிவுகள் எதுவும் இல்லை.' : 'No daily record history available for this batch to render analytics graphs.'}
            </div>
          ) : (
            <>
              {/* Top 4 Single-Batch KPI Stat Summary Cards Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {/* Card 1: Live Birds Left / Dispatched Birds */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">{displayLiveBirdsLabel}</span>
                    <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600 border border-emerald-100">
                      <Bird className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-black text-slate-900 tracking-tight">{displayLiveBirdsVal.toLocaleString()}</span>
                    {language !== 'ta' && <span className="text-xs font-bold text-slate-500">birds</span>}
                  </div>
                </div>

                {/* Card 2: Total Mortality */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">{language === 'ta' ? 'மொத்த இறப்பு' : 'TOTAL MORTALITY'}</span>
                    <div className="rounded-xl bg-rose-50 p-2 text-rose-600 border border-rose-100">
                      <Activity className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-black text-rose-700 tracking-tight">{totalMortality.toLocaleString()}</span>
                    {language !== 'ta' && <span className="text-xs font-bold text-slate-500">birds</span>}
                  </div>
                </div>

                {/* Card 3: Latest Avg Bird Weight / Dispatched Avg Weight */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">{displayAvgWeightLabel}</span>
                    <div className="rounded-xl bg-purple-50 p-2 text-purple-600 border border-purple-100">
                      <TrendingUp className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-black text-purple-800 tracking-tight">{displayAvgWeightVal}</span>
                    <span className="text-xs font-bold text-slate-500">{language === 'ta' ? 'கி' : 'g'}</span>
                  </div>
                </div>

                {/* Card 4: Total Feed Consumed */}
                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">{language === 'ta' ? 'மொத்த தீவனம்' : 'TOTAL FEED'}</span>
                    <div className="rounded-xl bg-amber-50 p-2 text-amber-600 border border-amber-100">
                      <Wheat className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-2xl font-black text-slate-900 tracking-tight">{totalFeedBags}</span>
                    <span className="text-xs font-bold text-slate-500">{language === 'ta' ? 'பைகள்' : 'bags'}</span>
                  </div>
                </div>
              </div>

              {/* Modern Graphs Grid (4 Single-Batch Daily Charts in 2x2 layout) */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Chart 1: Daily Mortality Count Graph */}
                <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="rounded-xl bg-rose-100 p-2 text-rose-700">
                        <Activity className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                          {language === 'ta' ? `தினசரி இறப்பு (${selectedBatch?.batchNumber})` : `Daily Mortality (${selectedBatch?.batchNumber})`}
                        </h2>
                        <p className="text-[11px] font-semibold text-slate-400">{language === 'ta' ? 'தினசரி இறப்புப் பதிவு' : 'Daily recorded bird mortality'}</p>
                      </div>
                    </div>
                    <span className="rounded-xl bg-rose-50 border border-rose-100 px-2.5 py-1 text-xs font-black text-rose-700">
                      {language === 'ta' ? 'மொத்தம்:' : 'Total:'} {totalMortality}
                    </span>
                  </div>

                  <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} style={{ outline: 'none' }}>
                        <defs>
                          <linearGradient id="mortalityGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.9} />
                            <stop offset="100%" stopColor="#be123c" stopOpacity={0.65} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
                        <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} allowDecimals={false} />
                        <Tooltip content={<CustomTooltip language={language} />} />
                        <Bar dataKey="mortality" fill="url(#mortalityGrad)" name={language === 'ta' ? 'தினசரி இறப்பு' : 'Daily Mortality'} radius={[6, 6, 0, 0]} maxBarSize={32} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 2: Average Weight Growth vs Company Target */}
                <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="rounded-xl bg-emerald-100 p-2 text-emerald-800">
                        <TrendingUp className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                          {language === 'ta' ? 'எடை வளர்ச்சி vs இலக்கு' : 'Weight Growth vs Target'}
                        </h2>
                        <p className="text-[11px] font-semibold text-slate-400">{language === 'ta' ? 'எடை வளர்ச்சி ஒப்பீடு' : 'Actual weight in grams vs standard targets'}</p>
                      </div>
                    </div>
                    <span className="rounded-xl bg-emerald-50 border border-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-800">
                      {displayAvgWeightVal} {language === 'ta' ? 'கி' : 'g'}
                    </span>
                  </div>

                  <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }} style={{ outline: 'none' }}>
                        <defs>
                          <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity={0.35} />
                            <stop offset="100%" stopColor="#10b981" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
                        <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<CustomTooltip language={language} />} />
                        <Legend verticalAlign="top" align="right" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
                        <Area type="monotone" dataKey="actualWeight" stroke="#059669" strokeWidth={3} fill="url(#weightGrad)" name={language === 'ta' ? 'உண்மையான எடை (கி)' : 'Actual Weight (g)'} dot={false} activeDot={{ r: 6, fill: '#059669', stroke: '#fff', strokeWidth: 2 }} />
                        <Line type="monotone" dataKey="targetWeight" stroke="#a855f7" strokeDasharray="4 4" strokeWidth={2.5} name={language === 'ta' ? 'நிறுவன இலக்கு (கி)' : 'Company Target (g)'} dot={false} activeDot={{ r: 5 }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 3: Feed Consumption vs Target per Bird */}
                <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="rounded-xl bg-amber-100 p-2 text-amber-800">
                        <Wheat className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                          {language === 'ta' ? 'தீவனப் பயன்பாடு vs இலக்கு' : 'Feed Intake vs Target'}
                        </h2>
                        <p className="text-[11px] font-semibold text-slate-400">{language === 'ta' ? 'ஒரு கோழிக்கு தீவன ஒப்பீடு' : 'Gram intake per bird vs expected targets'}</p>
                      </div>
                    </div>
                    <span className="rounded-xl bg-amber-50 border border-amber-100 px-2.5 py-1 text-xs font-black text-amber-800">
                      {language === 'ta' ? 'கி/எண்ணிக்கை' : 'g/bird ratio'}
                    </span>
                  </div>

                  <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }} style={{ outline: 'none' }}>
                        <defs>
                          <linearGradient id="feedGramGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.35} />
                            <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
                        <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<CustomTooltip language={language} />} />
                        <Legend verticalAlign="top" align="right" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
                        <Area type="monotone" dataKey="actualFeedGramPerBird" stroke="#d97706" strokeWidth={3} fill="url(#feedGramGrad)" name={language === 'ta' ? 'உண்மையான தீவனம் (கி/எண்ணிக்கை)' : 'Actual Feed (g/bird)'} dot={false} activeDot={{ r: 6, fill: '#d97706', stroke: '#fff', strokeWidth: 2 }} />
                        <Line type="monotone" dataKey="targetFeed" stroke="#10b981" strokeDasharray="4 4" strokeWidth={2.5} name={language === 'ta' ? 'நிறுவன இலக்கு (கி)' : 'Company Target (g)'} dot={false} activeDot={{ r: 5 }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 4: Daily Total Feed Consumed (kg) */}
                <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="rounded-xl bg-indigo-100 p-2 text-indigo-800">
                        <BarChart3 className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                          {language === 'ta' ? 'மொத்த தீவனம் (கிலோ)' : 'Total Feed (kg)'}
                        </h2>
                        <p className="text-[11px] font-semibold text-slate-400">{language === 'ta' ? 'தினசரி தீவன அளவு' : 'Total daily farm feed usage in kilograms'}</p>
                      </div>
                    </div>
                    <span className="rounded-xl bg-indigo-50 border border-indigo-100 px-2.5 py-1 text-xs font-black text-indigo-800">
                      {totalFeedKg.toLocaleString()} {language === 'ta' ? 'கிலோ' : 'kg total'}
                    </span>
                  </div>

                  <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }} style={{ outline: 'none' }}>
                        <defs>
                          <linearGradient id="feedGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#6366f1" stopOpacity={0.9} />
                            <stop offset="100%" stopColor="#4338ca" stopOpacity={0.65} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
                        <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <Tooltip content={<CustomTooltip language={language} />} />
                        <Bar dataKey="feedConsumptionKg" fill="url(#feedGrad)" name={language === 'ta' ? 'தீவனப் பயன்பாடு (கிலோ)' : 'Feed Consumed (kg)'} radius={[6, 6, 0, 0]} maxBarSize={32} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* VIEW 2: BATCH PERFORMANCE COMPARISON (ALL BATCHES) */}
      {viewMode === 'comparison' && (
        <div className="space-y-6">
          {reportSection === 'operations' && (
          <>
          {/* Top 4 Combined Summary KPI Cards Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* Card 1: Total Dispatched Birds */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  {language === 'ta' ? 'அனைத்து தொகுதி விநியோகம்' : 'TOTAL DISPATCHED BIRDS'}
                </span>
                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600 border border-emerald-100">
                  <Bird className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-2xl font-black text-slate-900 tracking-tight">{overallBirdsVal.toLocaleString()}</span>
                {language !== 'ta' && <span className="text-xs font-bold text-slate-500">birds</span>}
              </div>
            </div>

            {/* Card 2: Total Mortality */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  {language === 'ta' ? 'அனைத்து தொகுதி இறப்பு' : 'TOTAL MORTALITY'}
                </span>
                <div className="rounded-xl bg-rose-50 p-2 text-rose-600 border border-rose-100">
                  <Activity className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-2xl font-black text-rose-700 tracking-tight">{summaryTotals.mortality.toLocaleString()}</span>
                {language !== 'ta' && <span className="text-xs font-bold text-slate-500">birds</span>}
              </div>
            </div>

            {/* Card 3: Total Weight (kg) */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  {language === 'ta' ? 'அனைத்து தொகுதி மொத்த எடை' : 'TOTAL WEIGHT'}
                </span>
                <div className="rounded-xl bg-purple-50 p-2 text-purple-600 border border-purple-100">
                  <Scale className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-2xl font-black text-purple-800 tracking-tight">{summaryTotals.dispatchedWeight.toLocaleString()}</span>
                <span className="text-xs font-bold text-slate-500">{language === 'ta' ? 'கிலோ' : 'kg'}</span>
              </div>
            </div>

            {/* Card 4: Total Feed Consumed */}
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  {language === 'ta' ? 'அனைத்து தொகுதி தீவனம்' : 'TOTAL FEED'}
                </span>
                <div className="rounded-xl bg-amber-50 p-2 text-amber-600 border border-amber-100">
                  <Wheat className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-2xl font-black text-slate-900 tracking-tight">{summaryTotals.feedBags}</span>
                <span className="text-xs font-bold text-slate-500">{language === 'ta' ? 'பைகள்' : 'bags'}</span>
              </div>
            </div>
          </div>

          {/* 6 Multi-Batch Comparison Charts Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Compare Card 1: Total Mortality */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-rose-100 p-2 text-rose-700">
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      {language === 'ta' ? 'மொத்த இறப்பு' : 'Total Mortality'}
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-400">{language === 'ta' ? 'மொத்த இறந்த கோழிகள்' : 'Total mortality count per batch'}</p>
                  </div>
                </div>
                <span className="rounded-xl px-2.5 py-1 text-xs font-black text-rose-700 bg-rose-50 border border-rose-100">
                  {language === 'ta' ? 'கோழிகள்' : 'birds'}
                </span>
              </div>
              <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={batchSummaries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }} style={{ outline: 'none' }}>
                    <defs>
                      <linearGradient id="mortCompareGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#be123c" stopOpacity={0.65} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
                    <XAxis dataKey="batchNumber" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip content={<CustomTooltip language={language} />} />
                    <Bar dataKey="totalMortality" fill="url(#mortCompareGrad)" name={language === 'ta' ? 'மொத்த இறப்பு' : 'Total Mortality'} radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Compare Card 2: Dispatched Birds */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-blue-100 p-2 text-blue-700">
                    <Bird className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      {language === 'ta' ? 'விநியோக கோழிகள்' : 'Dispatched Birds'}
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-400">{language === 'ta' ? 'விற்பனை கோழிகள் எண்ணிக்கை' : 'Dispatched bird count per batch'}</p>
                  </div>
                </div>
                <span className="rounded-xl px-2.5 py-1 text-xs font-black text-blue-700 bg-blue-50 border border-blue-100">
                  {language === 'ta' ? 'கோழிகள்' : 'birds'}
                </span>
              </div>
              <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={batchSummaries} margin={{ top: 10, right: 10, left: -10, bottom: 0 }} style={{ outline: 'none' }}>
                    <defs>
                      <linearGradient id="birdCompareGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#1d4ed8" stopOpacity={0.65} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
                    <XAxis dataKey="batchNumber" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip language={language} />} />
                    <Bar dataKey="totalDispatchedBirds" fill="url(#birdCompareGrad)" name={language === 'ta' ? 'விநியோக கோழிகள்' : 'Dispatched Birds'} radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Compare Card 3: Feed Consumed (Bags) */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-amber-100 p-2 text-amber-800">
                    <Wheat className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      {language === 'ta' ? 'தீவனப் பயன்பாடு (பைகள்)' : 'Feed Consumed (Bags)'}
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-400">{language === 'ta' ? 'மொத்த தீவன பைகள்' : 'Total feed bags consumed per batch'}</p>
                  </div>
                </div>
                <span className="rounded-xl px-2.5 py-1 text-xs font-black text-amber-800 bg-amber-50 border border-amber-100">
                  {language === 'ta' ? 'பைகள்' : 'Bags'}
                </span>
              </div>
              <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={batchSummaries} margin={{ top: 10, right: 10, left: -10, bottom: 0 }} style={{ outline: 'none' }}>
                    <defs>
                      <linearGradient id="feedCompareGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#b45309" stopOpacity={0.65} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
                    <XAxis dataKey="batchNumber" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip language={language} />} />
                    <Bar dataKey="totalFeedBags" fill="url(#feedCompareGrad)" name={language === 'ta' ? 'தீவன பைகள்' : 'Feed Bags'} radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Compare Card 4: Average Weight (g) */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-purple-100 p-2 text-purple-700">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      {language === 'ta' ? 'சராசரி எடை (கிராம்)' : 'Average Weight (g)'}
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-400">{language === 'ta' ? 'சராசரி கோழி எடை' : 'Average bird weight in grams per batch'}</p>
                  </div>
                </div>
                <span className="rounded-xl px-2.5 py-1 text-xs font-black text-purple-700 bg-purple-50 border border-purple-100">
                  {language === 'ta' ? 'கி' : 'g'}
                </span>
              </div>
              <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={batchSummaries} margin={{ top: 10, right: 10, left: -10, bottom: 0 }} style={{ outline: 'none' }}>
                    <defs>
                      <linearGradient id="weightCompareGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#6d28d9" stopOpacity={0.65} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
                    <XAxis dataKey="batchNumber" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip language={language} />} />
                    <Bar dataKey="avgWeightGrams" fill="url(#weightCompareGrad)" name={language === 'ta' ? 'சராசரி எடை (கி)' : 'Avg Weight (g)'} radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Compare Card 5: Total Dispatched Weight (kg) */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-teal-100 p-2 text-teal-800">
                    <Scale className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      {language === 'ta' ? 'மொத்த எடை (கிலோ)' : 'Total Weight (kg)'}
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-400">{language === 'ta' ? 'மொத்த உற்பத்தியான எடை' : 'Total dispatched weight in kg per batch'}</p>
                  </div>
                </div>
                <span className="rounded-xl px-2.5 py-1 text-xs font-black text-teal-800 bg-teal-50 border border-teal-100">
                  {language === 'ta' ? 'கிலோ' : 'kg'}
                </span>
              </div>
              <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={batchSummaries} margin={{ top: 10, right: 10, left: -10, bottom: 0 }} style={{ outline: 'none' }}>
                    <defs>
                      <linearGradient id="totalWtCompareGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0d9488" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#115e59" stopOpacity={0.65} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
                    <XAxis dataKey="batchNumber" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip language={language} />} />
                    <Bar dataKey="totalDispatchedWeight" fill="url(#totalWtCompareGrad)" name={language === 'ta' ? 'மொத்த எடை (கிலோ)' : 'Total Weight (kg)'} radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Compare Card 6: FCR Ratio Compare */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs hover:shadow-md transition-all space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="rounded-xl bg-emerald-100 p-2 text-emerald-800">
                    <Activity className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      {language === 'ta' ? 'FCR விகிதம்' : 'FCR Ratio'}
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-400">{language === 'ta' ? 'குறைந்த FCR மேலானது' : 'Feed Conversion Ratio per batch'}</p>
                  </div>
                </div>
                <span className="rounded-xl px-2.5 py-1 text-xs font-black text-emerald-800 bg-emerald-50 border border-emerald-100">
                  FCR
                </span>
              </div>
              <div className="h-72 w-full pt-2 outline-none focus:outline-none select-none [&_*]:outline-none">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={batchSummaries} margin={{ top: 10, right: 10, left: -10, bottom: 0 }} style={{ outline: 'none' }}>
                    <defs>
                      <linearGradient id="fcrCompareGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#047857" stopOpacity={0.65} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" opacity={0.7} />
                    <XAxis dataKey="batchNumber" tick={{ fontSize: 11, fill: '#64748b', fontWeight: 700 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b', fontWeight: 600 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip language={language} />} />
                    <Bar dataKey="fcr" fill="url(#fcrCompareGrad)" name={language === 'ta' ? 'FCR விகிதம்' : 'FCR Ratio'} radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
            </div>
          </div>
        </div>
        </>
        )}

        {/* Overall Income & Expense Summary + 5 Financial Comparison Graphs */}
        {reportSection === 'finance' && (
        <div className="pt-1 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-slate-200/80 pb-3">
            <div className="rounded-xl bg-emerald-100 p-2 text-emerald-700 shrink-0">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900">
                {language === 'ta' ? 'ஒட்டுமொத்த வரவு, செலவு & லாபப் பகுப்பாய்வு' : 'Overall Income, Expense & Profit Comparison'}
              </h2>
              <p className="text-[11px] font-semibold text-slate-500">
                {language === 'ta'
                  ? 'கிலோ விலை நிறுவனம் வழங்கிய இறுதி தொகையிலிருந்து மட்டும் கணக்கிடப்படுகிறது'
                  : 'Company price per kg is calculated strictly from "Final Amount Given by Company" ÷ dispatched net kg'}
              </p>
            </div>
          </div>

          {/* 5 Overall Financial KPI Cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-b from-emerald-50/70 to-white p-4 shadow-2xs min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 truncate">
                  {language === 'ta' ? 'மொத்த வரவு' : 'OVERALL INCOME'}
                </span>
                <TrendingUp className="h-4 w-4 text-emerald-600 shrink-0" />
              </div>
              <p className="mt-2 text-lg sm:text-xl font-black text-emerald-800 truncate">
                {formatINR(summaryTotals.overallIncome)}
              </p>
              <span className="text-[10px] font-semibold text-slate-500 truncate block">
                {language === 'ta' ? 'அனைத்து தொகுதிகள்' : 'All batches combined'}
              </span>
            </div>

            <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-b from-amber-50/70 to-white p-4 shadow-2xs min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 truncate">
                  {language === 'ta' ? 'மொத்த செலவு' : 'OVERALL EXPENSE'}
                </span>
                <TrendingDown className="h-4 w-4 text-amber-600 shrink-0" />
              </div>
              <p className="mt-2 text-lg sm:text-xl font-black text-amber-900 truncate">
                {formatINR(summaryTotals.overallExpense)}
              </p>
              <span className="text-[10px] font-semibold text-slate-500 truncate block">
                {language === 'ta' ? 'அனைத்து செலவுகள்' : 'All batch expenses'}
              </span>
            </div>

            <div className={`rounded-2xl border p-4 shadow-2xs min-w-0 ${summaryTotals.overallProfit < 0 ? 'border-rose-200 bg-gradient-to-b from-rose-50/80 to-white' : 'border-purple-200 bg-gradient-to-b from-purple-50/80 to-white'}`}>
              <div className="flex items-center justify-between gap-1">
                <span className={`text-[10px] font-black uppercase tracking-wider truncate ${summaryTotals.overallProfit < 0 ? 'text-rose-700' : 'text-purple-700'}`}>
                  {summaryTotals.overallProfit < 0 ? (language === 'ta' ? 'மொத்த இழப்பு' : 'OVERALL LOSS') : (language === 'ta' ? 'மொத்த லாபம்' : 'OVERALL PROFIT')}
                </span>
                <IndianRupee className={`h-4 w-4 shrink-0 ${summaryTotals.overallProfit < 0 ? 'text-rose-600' : 'text-purple-600'}`} />
              </div>
              <p className={`mt-2 text-lg sm:text-xl font-black truncate ${summaryTotals.overallProfit < 0 ? 'text-rose-700' : 'text-purple-900'}`}>
                {formatINR(summaryTotals.overallProfit)}
              </p>
              <span className="text-[10px] font-semibold text-slate-500 truncate block">
                {language === 'ta' ? 'வரவு − செலவு' : 'Income − Expense'}
              </span>
            </div>

            <div className="rounded-2xl border border-sky-200/80 bg-gradient-to-b from-sky-50/70 to-white p-4 shadow-2xs min-w-0">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-sky-700 truncate">
                  {language === 'ta' ? 'சராசரி கிலோ விலை' : 'AVG PRICE / KG'}
                </span>
                <Scale className="h-4 w-4 text-sky-600 shrink-0" />
              </div>
              <p className="mt-2 text-lg sm:text-xl font-black text-slate-900 truncate">
                {summaryTotals.overallCompanyPricePerKg !== null ? formatINR(summaryTotals.overallCompanyPricePerKg, true) : '—'}
              </p>
              <span className="text-[10px] font-semibold text-slate-500 truncate block">
                {language === 'ta' ? 'நிறுவன தொகை மட்டும்' : 'Company amt only'}
              </span>
            </div>

            <div className={`rounded-2xl border p-4 shadow-2xs min-w-0 col-span-2 lg:col-span-1 ${summaryTotals.overallProfitPerKg !== null && summaryTotals.overallProfitPerKg < 0 ? 'border-rose-200 bg-gradient-to-b from-rose-50/75 to-white' : 'border-cyan-200/80 bg-gradient-to-b from-cyan-50/75 to-white'}`}>
              <div className="flex items-center justify-between gap-1">
                <span className={`text-[10px] font-black uppercase tracking-wider truncate ${summaryTotals.overallProfitPerKg !== null && summaryTotals.overallProfitPerKg < 0 ? 'text-rose-700' : 'text-cyan-700'}`}>
                  {language === 'ta' ? 'ஒரு கிலோ லாபம்' : 'AVG PROFIT / KG'}
                </span>
                <Activity className={`h-4 w-4 shrink-0 ${summaryTotals.overallProfitPerKg !== null && summaryTotals.overallProfitPerKg < 0 ? 'text-rose-600' : 'text-cyan-600'}`} />
              </div>
              <p className={`mt-2 text-lg sm:text-xl font-black truncate ${summaryTotals.overallProfitPerKg !== null && summaryTotals.overallProfitPerKg < 0 ? 'text-rose-700' : 'text-cyan-900'}`}>
                {summaryTotals.overallProfitPerKg !== null ? formatINR(summaryTotals.overallProfitPerKg, true) : '—'}
              </p>
              <span className="text-[10px] font-semibold text-slate-500 truncate block">
                {language === 'ta' ? 'மொத்த லாபம் ÷ எடை' : 'Net profit ÷ kg'}
              </span>
            </div>
          </div>

          {/* 5 Financial Comparison Graphs Grid */}
          {financialComparisonCharts}
        </div>
        )}
      </div>
      )}
    </div>
  );
};
