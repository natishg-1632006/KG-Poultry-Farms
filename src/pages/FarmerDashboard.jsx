import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { dbGetBatches, dbGetDailyRecords, dbGetFeedArrivals, dbGetDispatches, dbGetBatchFinances, dbSubscribeToBatches } from '../services/dbService';
import { formatFeedStock, kgToBags, calculateActiveBatchFCR, calculateCFCR, calculateDayOfBatch, calculateBatchFinancialSummary } from '../utils/calculations';
import { KG_PER_BAG, AVERAGE_WEIGHT_TARGETS } from '../constants/companyTargets';
import { DashboardKpiCard } from '../components/common/DashboardKpiCard';
import { Badge } from '../components/common/Badge';
import { WeatherWidget } from '../components/common/WeatherWidget';
import { BatchFinanceSummaryStrip } from '../components/finance/BatchFinanceSummaryStrip';
import { HeartPulse, Wheat, Layers, AlertTriangle, Scale, TrendingUp, ChevronDown } from 'lucide-react';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import chicksBadge from '../assets/kpi/chicks-badge.jpg';
import feedBadge from '../assets/kpi/feed-badge.jpg';
import mortalityBadge from '../assets/kpi/mortality-badge.jpg';
import weightBadge from '../assets/kpi/weight-badge.jpg';
import fcrBadge from '../assets/kpi/fcr-badge.jpg';
import cfcrBadge from '../assets/kpi/cfcr-badge.jpg';

export const FarmerDashboard = () => {
  const { userProfile } = useAuth();
  const { language, t } = useLanguage();
  const [assignedBatches, setAssignedBatches] = useState([]);
  const [activeBatch, setActiveBatch] = useState(null);
  const [records, setRecords] = useState([]);
  const [feedArrivals, setFeedArrivals] = useState([]);
  const [dispatches, setDispatches] = useState([]);
  const [financeEntries, setFinanceEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  const activeBatchRef = useRef(activeBatch);
  activeBatchRef.current = activeBatch;

  useEffect(() => {
    let isMounted = true;
    loadFarmerData();

    const handleDataUpdated = () => {
      if (isMounted) {
        loadFarmerData(activeBatchRef.current?.id || null);
      }
    };

    const unsubscribe = dbSubscribeToBatches((updatedBatches) => {
      if (!isMounted) return;
      if (Array.isArray(updatedBatches) && updatedBatches.length > 0) {
        setAssignedBatches(updatedBatches);
        const currentId = activeBatchRef.current?.id;
        let selected = currentId ? updatedBatches.find(b => b.id === currentId) : null;
        if (!selected) {
          selected = updatedBatches.find(b => (b.status || '').toLowerCase() === 'active') || updatedBatches[0];
        }
        setActiveBatch(selected);
        if (selected) {
          Promise.all([
            dbGetDailyRecords(selected.id),
            dbGetFeedArrivals(selected.id),
            dbGetDispatches(),
            dbGetBatchFinances(selected.id)
          ]).then(([rMap, fList, allDisp, finList]) => {
            if (!isMounted) return;
            const recordsArr = rMap && typeof rMap === 'object' ? Object.values(rMap) : [];
            setRecords(recordsArr.sort((a, b) => (b?.recordDate || '').localeCompare(a?.recordDate || '')));
            setFeedArrivals(Array.isArray(fList) ? fList : []);
            setDispatches((Array.isArray(allDisp) ? allDisp : []).filter(d => d && d.batchId === selected.id));
            setFinanceEntries(Array.isArray(finList) ? finList : []);
          }).catch(err => console.warn('Realtime update load warning:', err));
        }
      }
    });

    window.addEventListener('kg_records_updated', handleDataUpdated);
    window.addEventListener('kg_sync_completed', handleDataUpdated);

    return () => {
      isMounted = false;
      unsubscribe();
      window.removeEventListener('kg_records_updated', handleDataUpdated);
      window.removeEventListener('kg_sync_completed', handleDataUpdated);
    };
  }, [userProfile]);

  async function loadFarmerData(targetBatchId = null) {
    try {
      const allBatches = await dbGetBatches();
      const farmerBatches = Array.isArray(allBatches) ? allBatches : [];
      setAssignedBatches(farmerBatches);

      let selected = null;
      if (targetBatchId) {
        selected = farmerBatches.find(b => b.id === targetBatchId);
      }
      if (!selected) {
        selected = farmerBatches.find(b => (b.status || '').toLowerCase() === 'active');
      }
      if (!selected) {
        selected = farmerBatches.length > 0 ? farmerBatches[0] : null;
      }
      setActiveBatch(selected);

      if (selected) {
        try {
          const [rMap, fList, allDisp, finList] = await Promise.all([
            dbGetDailyRecords(selected.id),
            dbGetFeedArrivals(selected.id),
            dbGetDispatches(),
            dbGetBatchFinances(selected.id)
          ]);
          const recordsArr = rMap && typeof rMap === 'object' ? Object.values(rMap) : [];
          setRecords(recordsArr.sort((a, b) => (b?.recordDate || '').localeCompare(a?.recordDate || '')));
          setFeedArrivals(Array.isArray(fList) ? fList : []);
          setDispatches((Array.isArray(allDisp) ? allDisp : []).filter(d => d && d.batchId === selected.id));
          setFinanceEntries(Array.isArray(finList) ? finList : []);
        } catch (subErr) {
          console.warn('Sub-collection load notice:', subErr);
        }
      }
    } catch (err) {
      console.error('Failed loading farmer dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <LoadingSpinner message="Loading Farmer Portal..." />;
  }

  let totalDispatchedBirds = 0;
  let totalDispatchedWeight = 0;

  for (const d of (dispatches || [])) {
    if (!d) continue;
    const setsRaw = d.boxSets || [];
    const sets = Array.isArray(setsRaw) ? setsRaw : Object.values(setsRaw || {});
    const loadedSets = sets.filter(s => Number(s?.loadedWeight) > 0 || Number(s?.totalChickenWeight) > 0);
    const setBirds = loadedSets.reduce((sum, s) => sum + Number(s?.chickenCount || 0), 0);
    const setWeight = loadedSets.reduce((sum, s) => sum + Number(s?.totalChickenWeight || 0), 0);

    const birds = setBirds > 0 ? setBirds : Number(d.birdsCount || d.totalBirds || d.totalChickens || 0);
    const weight = setWeight > 0 ? setWeight : Number(d.totalWeight || d.netWeight || 0);

    totalDispatchedBirds += birds;
    totalDispatchedWeight += weight;
  }

  const initialChicks = activeBatch ? Number(activeBatch.initialChickCount || 0) : 0;
  const totalMortality = (records || []).reduce((acc, r) => acc + Number(r?.mortalityCount || 0), 0);
  const remainingChicks = activeBatch && activeBatch.remainingChickCount !== undefined
    ? Number(activeBatch.remainingChickCount)
    : Math.max(0, initialChicks - totalMortality - totalDispatchedBirds);

  const rawConsumedBags = (records || []).reduce((acc, r) => {
    const bags = r?.feedConsumptionBags || kgToBags(r?.feedConsumption || 0, KG_PER_BAG);
    return acc + Number(bags || 0);
  }, 0);

  const totalFeedArrivedBags = (feedArrivals || []).reduce((acc, f) => {
    if (!f) return acc;
    const isReturn = f.transactionType === 'Return';
    const totalKg = Number(f.quantityReceivedKg ?? f.quantityReceived ?? ((Number(f.bagsReceived || 0) * KG_PER_BAG) + Number(f.additionalKg || 0)));
    const bags = totalKg / KG_PER_BAG;
    if (isReturn) {
      return acc - bags;
    } else {
      return acc + bags;
    }
  }, 0);

  const totalArrivedBagsFinal = Math.max(0, totalFeedArrivedBags);
  const hasReturns = feedArrivals.some(f => f.transactionType === 'Return');
  const isBatchDone = (activeBatch?.status || '').toLowerCase() === 'completed';

  const survivingBirds = initialChicks > 0 ? Math.max(0, initialChicks - totalMortality) : remainingChicks;
  const finalDispatchedBirds = isBatchDone
    ? (totalDispatchedBirds > 0 ? Math.max(totalDispatchedBirds, survivingBirds) : survivingBirds)
    : totalDispatchedBirds;

  const totalFeedConsumedBags = (hasReturns || isBatchDone) && totalArrivedBagsFinal > 0
    ? Math.min(rawConsumedBags, totalArrivedBagsFinal)
    : rawConsumedBags;

  const totalFeedConsumedKg = totalFeedConsumedBags * KG_PER_BAG;

  const consumedStr = Number.isInteger(totalFeedConsumedBags) ? totalFeedConsumedBags : parseFloat(totalFeedConsumedBags.toFixed(1));
  const arrivedStr = Number.isInteger(totalArrivedBagsFinal) ? totalArrivedBagsFinal : parseFloat(totalArrivedBagsFinal.toFixed(1));

  const latestRecord = records.length > 0 ? records[0] : null;
  const latestAvgWeight = latestRecord ? Number(latestRecord.averageWeight || 0) : 0;

  // Active/Completed FCR calculation using feed consumed, avg weight, remaining chicks, and total dispatched weight
  const activeFCR = calculateActiveBatchFCR(
    totalFeedConsumedKg,
    latestAvgWeight,
    remainingChicks,
    totalDispatchedWeight,
    isBatchDone
  );

  const todayStr = new Date().toISOString().split('T')[0];
  const flockAgeDays = activeBatch
    ? calculateDayOfBatch(activeBatch.chickArrivalDate, todayStr, activeBatch.startDate)
    : 1;

  const displayChicksVal = isBatchDone
    ? `${totalDispatchedBirds.toLocaleString()} / ${initialChicks.toLocaleString()}`
    : `${Number(remainingChicks).toLocaleString()} / ${initialChicks.toLocaleString()}`;

  const displayChicksSubtext = isBatchDone
    ? (language === 'ta' ? 'விநியோகிக்கப்பட்டவை / ஆரம்ப குஞ்சுகள்' : 'Dispatched / Initial Chicks')
    : t('liveInitialChicks');

  const dispatchedAvgWeightGrams = totalDispatchedBirds > 0
    ? Math.round((totalDispatchedWeight / totalDispatchedBirds) * 1000)
    : 0;

  const effectiveAvgWeightForCFCR = (isBatchDone || totalDispatchedBirds > 0) && dispatchedAvgWeightGrams > 0
    ? dispatchedAvgWeightGrams
    : latestAvgWeight;
  const activeCFCR = calculateCFCR(activeFCR, effectiveAvgWeightForCFCR);

  const displayAvgWeight = (isBatchDone || totalDispatchedBirds > 0) && dispatchedAvgWeightGrams > 0
    ? `${dispatchedAvgWeightGrams} g`
    : (latestAvgWeight ? `${latestAvgWeight} g` : '0 g');

  const displayAvgWeightSubtext = (isBatchDone || totalDispatchedBirds > 0) && dispatchedAvgWeightGrams > 0
    ? (language === 'ta' ? 'அனுப்பப்பட்ட சராசரி எடை (எடை / கோழிகள்)' : 'Dispatched Avg (Total Wt / Dispatched Birds)')
    : (latestRecord ? `${t('latestEntry')}: ${latestRecord.recordDate}` : t('noDailyRecordsYet'));

  const hasLiveActiveBatch = assignedBatches.some(b => (b.status || '').toLowerCase() === 'active');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <h1 className="text-base sm:text-2xl font-black tracking-tight text-slate-900 truncate shrink-0">
          {t('farmerPortal')}
        </h1>

        {/* If Active Batch exists: Show compact badge */}
        {hasLiveActiveBatch && activeBatch && (
          <div className="inline-flex items-center gap-1.5 sm:gap-2 rounded-xl bg-emerald-50 border border-emerald-200/80 px-2.5 py-1.5 text-[11px] sm:text-xs font-bold text-emerald-900 shadow-2xs shrink-0">
            <span>{t('batchNumber')}: <strong className="text-emerald-800 font-extrabold">{activeBatch.batchNumber}</strong> • Day {flockAgeDays}</span>
            <Badge variant={activeBatch.status} className="text-[10px] px-1.5 py-0.5">{activeBatch.status}</Badge>
          </div>
        )}

        {/* If NO Active Batch exists: Show a sleek, compact, elegant batch selector pill */}
        {!hasLiveActiveBatch && assignedBatches.length > 0 && (
          <div className="relative inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200/90 py-1 px-2 shadow-2xs shrink-0 max-w-[55%] sm:max-w-xs">
            <Layers className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
            <div className="relative flex items-center min-w-0 flex-1">
              <select
                value={activeBatch?.id || ''}
                onChange={(e) => loadFarmerData(e.target.value)}
                className="appearance-none bg-transparent pr-4 pl-0 py-0.5 text-xs font-extrabold text-slate-800 focus:outline-hidden cursor-pointer w-full truncate"
              >
                {assignedBatches.map(b => (
                  <option key={b.id} value={b.id} className="text-slate-900 font-semibold bg-white">
                    {b.batchNumber} {b.batchName ? `• ${b.batchName}` : ''} ({b.status === 'Completed' ? (language === 'ta' ? 'முடிந்தது' : 'Done') : b.status})
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 h-3 w-3 text-slate-400" />
            </div>
            {activeBatch && (
              <Badge variant={activeBatch.status} className="hidden sm:inline-flex shrink-0 text-[10px] px-1.5 py-0.5">
                {activeBatch.status === 'Completed' ? (language === 'ta' ? 'முடிந்தது' : 'Done') : activeBatch.status}
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Live Village Weather & Poultry Advisories */}
      <WeatherWidget />

      {!activeBatch ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center text-emerald-900">
          <p className="font-bold text-base">{t('noActiveBatch')}</p>
          <p className="text-xs mt-1">{t('contactAdminBatch')}</p>
        </div>
      ) : (
        <>
          {/* 6 KPI Cards Grid (2 x 3) matching modern design */}
          {(() => {
            const chicksBase = initialChicks > 0 ? initialChicks : 1;
            const chicksActiveCount = isBatchDone ? totalDispatchedBirds : Number(remainingChicks);
            const chicksPct = initialChicks > 0 ? Math.min(100, Math.round((chicksActiveCount / chicksBase) * 100)) : 0;

            const feedPct = totalArrivedBagsFinal > 0
              ? Math.min(100, Math.round((totalFeedConsumedBags / totalArrivedBagsFinal) * 100))
              : 0;

            const mortalityPctVal = initialChicks > 0 ? ((totalMortality / initialChicks) * 100) : 0;
            const mortalityPctStr = `${mortalityPctVal.toFixed(1)}%`;
            const mortalityVariant = mortalityPctVal > 5 ? 'danger' : mortalityPctVal > 3 ? 'warn' : 'good';
            const mortalityStatusLabel = totalMortality === 0
              ? (language === 'ta' ? 'இயல்பு • 0 இறப்பு' : 'Normal • 0 Deaths')
              : mortalityPctVal > 5
              ? (language === 'ta' ? `உயர் இறப்பு • ${totalMortality.toLocaleString()}` : `High • ${totalMortality.toLocaleString()} Deaths`)
              : (language === 'ta' ? `மொத்த இறப்பு • ${totalMortality.toLocaleString()}` : `${totalMortality.toLocaleString()} Total Deaths`);

            const latestWeightDay = latestRecord && activeBatch
              ? Math.min(42, calculateDayOfBatch(activeBatch.chickArrivalDate, latestRecord.recordDate, activeBatch.startDate))
              : Math.min(42, Math.max(1, flockAgeDays));
            const targetWeightGrams = AVERAGE_WEIGHT_TARGETS[latestWeightDay] || null;
            const activeWeightGrams = (isBatchDone || totalDispatchedBirds > 0) && dispatchedAvgWeightGrams > 0
              ? dispatchedAvgWeightGrams
              : latestAvgWeight;
            const weightDiff = activeWeightGrams > 0 && targetWeightGrams ? (activeWeightGrams - targetWeightGrams) : null;

            const getRatioBadge = (val) => {
              if (!val) return { text: language === 'ta' ? 'தரவு இல்லை' : 'Pending Data', variant: 'neutral' };
              if (val <= 1.55) return { text: language === 'ta' ? 'சிறந்தது' : 'Excellent', variant: 'good' };
              if (val <= 1.65) return { text: language === 'ta' ? 'நல்லது' : 'Good', variant: 'good' };
              if (val <= 1.75) return { text: language === 'ta' ? 'சராசரி' : 'Average', variant: 'warn' };
              return { text: language === 'ta' ? 'கவனம் தேவை' : 'Needs Check', variant: 'danger' };
            };

            return (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {/* 1. Chicks Count */}
                <DashboardKpiCard
                  eyebrow={language === 'ta' ? 'மந்தை நலம்' : 'FLOCK HEALTH'}
                  title={t('chicksCount')}
                  value={displayChicksVal}
                  unitLabel={language === 'ta' ? 'குஞ்சுகள்' : 'CHICKS'}
                  icon={HeartPulse}
                  iconImage={chicksBadge}
                  theme="emerald"
                  ringPercent={chicksPct}
                  footerPill={
                    isBatchDone
                      ? (language === 'ta' ? `${chicksPct}% விற்பனை` : `${chicksPct}% Dispatched`)
                      : (language === 'ta' ? `${chicksPct}% இருப்பு` : `${chicksPct}% Stocked`)
                  }
                  footerRight={
                    isBatchDone
                      ? (language === 'ta' ? `விற்பனை: ${totalDispatchedBirds.toLocaleString()} | ஆரம்பம்: ${initialChicks.toLocaleString()}` : `Sold: ${totalDispatchedBirds.toLocaleString()} | Initial: ${initialChicks.toLocaleString()}`)
                      : (language === 'ta' ? `உயிர்: ${Number(remainingChicks).toLocaleString()} | ஆரம்பம்: ${initialChicks.toLocaleString()}` : `Live: ${Number(remainingChicks).toLocaleString()} | Initial: ${initialChicks.toLocaleString()}`)
                  }
                />

                {/* 2. Total Feed Consumed */}
                <DashboardKpiCard
                  eyebrow={language === 'ta' ? 'ஊட்டச்சத்து & தீவனம்' : 'NUTRITION & FEED'}
                  title={t('totalFeedConsumed')}
                  value={`${consumedStr} / ${arrivedStr}`}
                  unitLabel={language === 'ta' ? 'பைகள்' : 'BAGS'}
                  icon={Wheat}
                  iconImage={feedBadge}
                  theme="teal"
                  ringPercent={feedPct}
                  footerPill={language === 'ta' ? `${consumedStr} பைகள் பயன்பாடு` : `${consumedStr} Bags Consumed`}
                  footerRight={language === 'ta' ? `மொத்த வரவு: ${arrivedStr} பைகள்` : `Total Arrived: ${arrivedStr} Bags`}
                />

                {/* 3. Total Mortality */}
                <DashboardKpiCard
                  eyebrow={language === 'ta' ? 'மந்தை இழப்புகள்' : 'FLOCK LOSSES'}
                  title={t('totalMortality')}
                  value={totalMortality.toLocaleString()}
                  unitLabel={language === 'ta' ? 'இறப்பு' : 'MORTALITY'}
                  icon={AlertTriangle}
                  iconImage={mortalityBadge}
                  theme="amber"
                  metricBadge={{
                    value: mortalityPctStr,
                    subtext: language === 'ta' ? `${mortalityPctStr} இறப்பு விகிதம்` : `${mortalityPctStr} Mortality Rate`,
                    variant: mortalityVariant
                  }}
                  footerPill={mortalityStatusLabel}
                  footerRight={language === 'ta' ? 'மொத்த இறப்பு எண்ணிக்கை' : 'Cumulative mortality count'}
                />

                {/* 4. Latest / Dispatched Avg Weight */}
                <DashboardKpiCard
                  eyebrow={language === 'ta' ? 'எடை கண்காணிப்பு' : 'WEIGHT MONITORING'}
                  title={isBatchDone || totalDispatchedBirds > 0 ? (language === 'ta' ? 'அனுப்பப்பட்ட சராசரி எடை' : 'Dispatched Avg Weight') : t('latestAvgWeight')}
                  value={displayAvgWeight}
                  unitLabel={language === 'ta' ? 'சராசரி எடை' : 'AVERAGE WEIGHT'}
                  icon={Scale}
                  iconImage={weightBadge}
                  theme="sky"
                  statusPill={{
                    text: activeWeightGrams > 0
                      ? (weightDiff !== null
                          ? `${weightDiff > 0 ? '+' : ''}${weightDiff} g vs target`
                          : (language === 'ta' ? 'பதிவானது' : 'Logged'))
                      : (language === 'ta' ? 'பதிவுகள் இல்லை' : 'No records'),
                    variant: activeWeightGrams > 0 ? (weightDiff !== null && weightDiff < 0 ? 'warn' : 'good') : 'neutral',
                    icon: TrendingUp
                  }}
                  footerPill={displayAvgWeightSubtext}
                  footerRight={targetWeightGrams ? (language === 'ta' ? `இலக்கு: ${targetWeightGrams.toLocaleString()} g` : `Target: ${targetWeightGrams.toLocaleString()} g`) : (language === 'ta' ? 'இலக்கு: --' : 'Target: --')}
                />

                {/* 5. FCR */}
                <DashboardKpiCard
                  eyebrow={language === 'ta' ? 'மாற்றுத் திறன்' : 'CONVERSION EFFICIENCY'}
                  title={language === 'ta' ? 'தீவன மாற்று விகிதம் (FCR)' : 'Feed Conversion Ratio (FCR)'}
                  value={activeFCR ? activeFCR : '—'}
                  unitLabel="FCR"
                  icon={TrendingUp}
                  iconImage={fcrBadge}
                  theme="indigo"
                  statusPill={getRatioBadge(activeFCR)}
                  footerPill={activeFCR ? (language === 'ta' ? 'தீவன மாற்று விகிதம்' : 'Live batch FCR calculated') : (language === 'ta' ? 'FCR தரவு இல்லை' : 'No FCR data available')}
                  footerRight={language === 'ta' ? 'நிலையான இலக்கு: ~1.55' : 'Standard target: ~1.55'}
                />

                {/* 6. CFCR */}
                <DashboardKpiCard
                  eyebrow={language === 'ta' ? 'திருத்தப்பட்ட செயல்திறன்' : 'CUMULATIVE PERFORMANCE'}
                  title={language === 'ta' ? 'திருத்தப்பட்ட FCR (CFCR)' : 'Corrected FCR (CFCR)'}
                  value={activeCFCR ? activeCFCR : '—'}
                  unitLabel="CFCR"
                  icon={Scale}
                  iconImage={cfcrBadge}
                  theme="cyan"
                  statusPill={getRatioBadge(activeCFCR)}
                  footerPill={activeCFCR ? (language === 'ta' ? '2.0 kg நிலையான திருத்தம்' : 'Adjusted to 2.0 kg standard') : (language === 'ta' ? 'CFCR தரவு இல்லை' : 'No CFCR data available')}
                  footerRight={language === 'ta' ? 'அடிப்படை எடை: 2.0 kg' : 'Std weight: 2.0 kg'}
                />
              </div>
            );
          })()}

          {/* Income, Expense, Price/Kg & Final Earnings Summary */}
          <BatchFinanceSummaryStrip
            batch={activeBatch}
            summary={calculateBatchFinancialSummary(financeEntries, totalDispatchedWeight)}
          />
        </>
      )}
    </div>
  );
};
