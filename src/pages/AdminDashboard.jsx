import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { dbGetBatches, dbGetUsers, dbGetDispatches, dbGetAuditLogs, dbGetDailyRecords, dbGetBatchFinances, dbSubscribeToBatches } from '../services/dbService';
import { calculateActiveBatchFCR, calculateCFCR, calculateBatchFinancialSummary } from '../utils/calculations';
import { DashboardKpiCard } from '../components/common/DashboardKpiCard';
import { Badge } from '../components/common/Badge';
import { WeatherWidget } from '../components/common/WeatherWidget';
import { BatchFinanceSummaryStrip } from '../components/finance/BatchFinanceSummaryStrip';
import { Layers, Users, Truck, PlusCircle, ArrowRight, HeartPulse, TrendingUp, Scale } from 'lucide-react';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import chicksBadge from '../assets/kpi/chicks-badge.jpg';
import fcrBadge from '../assets/kpi/fcr-badge.jpg';
import cfcrBadge from '../assets/kpi/cfcr-badge.jpg';

export const AdminDashboard = () => {
  const { language, t } = useLanguage();
  const [batches, setBatches] = useState([]);
  const [users, setUsers] = useState([]);
  const [dispatches, setDispatches] = useState([]);
  const [logs, setLogs] = useState([]);
  const [activeFCR, setActiveFCR] = useState(null);
  const [activeCFCR, setActiveCFCR] = useState(null);
  const [featuredBatch, setFeaturedBatch] = useState(null);
  const [featuredFinanceSummary, setFeaturedFinanceSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const unsubscribe = dbSubscribeToBatches(() => {
      if (isMounted) loadData();
    });

    const handleDataUpdated = () => {
      if (isMounted) loadData();
    };

    window.addEventListener('kg_records_updated', handleDataUpdated);
    window.addEventListener('kg_sync_completed', handleDataUpdated);

    async function loadData() {
      try {
        const [bList, uList, dList, lList] = await Promise.all([
          dbGetBatches(),
          dbGetUsers(),
          dbGetDispatches(),
          dbGetAuditLogs()
        ]);
        if (!isMounted) return;
        setBatches(bList);
        setUsers(uList);
        setDispatches(dList);
        setLogs(lList);

        if (bList.length > 0) {
          const currentActive = bList.find(b => (b.status || '').toLowerCase() === 'active') || bList[0];
          const [rawDailyMap, finList] = await Promise.all([
            dbGetDailyRecords(currentActive.id),
            dbGetBatchFinances(currentActive.id)
          ]);
          const dailyRecords = Object.values(rawDailyMap || {}).sort((a, b) => b.recordDate.localeCompare(a.recordDate));
          const totalFeedConsumedKg = dailyRecords.reduce((sum, r) => sum + Number(r.feedConsumption || 0), 0);
          const latestAvgWeight = dailyRecords.length > 0 ? Number(dailyRecords[0].averageWeight || 0) : 0;
          const remainingChicks = Number(currentActive.remainingChickCount ?? currentActive.initialChickCount ?? 0);

          const batchDispatches = dList.filter(d => d.batchId === currentActive.id);
          let totalDispatchedBirds = 0;
          let totalDispatchedWeight = 0;
          for (const d of batchDispatches) {
            const setsRaw = d.boxSets || [];
            const sets = Array.isArray(setsRaw) ? setsRaw : Object.values(setsRaw || {});
            const loadedSets = sets.filter(s => Number(s?.loadedWeight) > 0 || Number(s?.totalChickenWeight) > 0);
            const setBirds = loadedSets.reduce((sum, s) => sum + Number(s?.chickenCount || 0), 0);
            const setWeight = loadedSets.reduce((sum, s) => sum + Number(s?.totalChickenWeight || 0), 0);
            totalDispatchedBirds += setBirds > 0 ? setBirds : Number(d.birdsCount || d.totalBirds || d.totalChickens || 0);
            totalDispatchedWeight += setWeight > 0 ? setWeight : Number(d.totalWeight || d.netWeight || 0);
          }
          const isBatchDone = (currentActive.status || '').toLowerCase() === 'completed';

          const computedFCR = calculateActiveBatchFCR(
            totalFeedConsumedKg,
            latestAvgWeight,
            remainingChicks,
            totalDispatchedWeight,
            isBatchDone
          );
          const effectiveAvgWeight = (isBatchDone || totalDispatchedBirds > 0) && totalDispatchedBirds > 0 && totalDispatchedWeight > 0
            ? (totalDispatchedWeight / totalDispatchedBirds)
            : latestAvgWeight;
          setActiveFCR(computedFCR);
          setActiveCFCR(calculateCFCR(computedFCR, effectiveAvgWeight));
          setFeaturedBatch(currentActive);
          setFeaturedFinanceSummary(calculateBatchFinancialSummary(finList, totalDispatchedWeight));
        }
      } catch (err) {
        console.error('Failed loading admin dashboard data:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
      unsubscribe();
      window.removeEventListener('kg_records_updated', handleDataUpdated);
      window.removeEventListener('kg_sync_completed', handleDataUpdated);
    };
  }, []);

  const activeBatches = batches.filter(b => b.status === 'Active');
  const farmersCount = users.filter(u => u.role === 'Farmer' && u.active).length;
  const totalChicks = activeBatches.reduce((acc, b) => acc + (Number(b.remainingChickCount) || Number(b.initialChickCount) || 0), 0);
  const totalDispatchedKg = dispatches.reduce((acc, d) => acc + (Number(d.totalWeight) || 0), 0);

  if (loading) {
    return <LoadingSpinner message="Loading Admin Dashboard..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0">
          <h1 className="text-base sm:text-2xl font-black tracking-tight text-slate-900 truncate">{t('adminDashboard')}</h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/admin/batches"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3 py-2 sm:px-4 sm:py-2.5 text-xs font-black text-white shadow-md shadow-emerald-600/20 ring-2 ring-emerald-500/20 hover:from-emerald-700 hover:to-teal-700 transition-all active:scale-95 shrink-0 whitespace-nowrap cursor-pointer"
          >
            <PlusCircle className="h-4 w-4 shrink-0" />
            <span>{t('newBatch')}</span>
          </Link>
          <Link
            to="/admin/users"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 sm:px-4 sm:py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shrink-0"
          >
            <Users className="h-4 w-4 shrink-0" />
            <span>{t('manageUsers')}</span>
          </Link>
        </div>
      </div>

      {/* Farm Village Weather Widget */}
      <WeatherWidget />

      {/* KPI Cards Grid (2 x 3) matching modern design */}
      {(() => {
        const activeBatchesCount = batches.filter(b => b.status === 'Active').length;
        const totalInitialChicks = activeBatches.reduce((acc, b) => acc + (Number(b.initialChickCount) || 0), 0);
        const liveChicksPct = totalInitialChicks > 0 ? Math.min(100, Math.round((totalChicks / totalInitialChicks) * 100)) : 0;

        const getRatioBadge = (val) => {
          if (!val) return { text: language === 'ta' ? 'தரவு இல்லை' : 'Pending Data', variant: 'neutral' };
          if (val <= 1.55) return { text: language === 'ta' ? 'சிறந்தது' : 'Excellent', variant: 'good' };
          if (val <= 1.65) return { text: language === 'ta' ? 'நல்லது' : 'Good', variant: 'good' };
          if (val <= 1.75) return { text: language === 'ta' ? 'சராசரி' : 'Average', variant: 'warn' };
          return { text: language === 'ta' ? 'கவனம் தேவை' : 'Needs Check', variant: 'danger' };
        };

        return (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <DashboardKpiCard
              eyebrow={language === 'ta' ? 'பண்ணை நிலை' : 'FARM OPERATIONS'}
              title={t('activeBatches')}
              value={activeBatchesCount}
              unitLabel={language === 'ta' ? 'தொகுதிகள்' : 'BATCHES'}
              icon={Layers}
              theme="emerald"
              statusPill={{
                text: activeBatchesCount > 0 ? (language === 'ta' ? 'இயக்கத்தில்' : 'Active') : (language === 'ta' ? 'ஏதுமில்லை' : 'Idle'),
                variant: activeBatchesCount > 0 ? 'good' : 'neutral'
              }}
              footerPill={t('inProductionShed')}
              footerRight={language === 'ta' ? `மொத்தம்: ${batches.length} தொகுதிகள்` : `Total: ${batches.length} Batches`}
            />
            <DashboardKpiCard
              eyebrow={language === 'ta' ? 'குழு & அணுகல்' : 'TEAM & ACCESS'}
              title={t('totalFarmers')}
              value={farmersCount}
              unitLabel={language === 'ta' ? 'விவசாயிகள்' : 'FARMERS'}
              icon={Users}
              theme="teal"
              statusPill={{
                text: language === 'ta' ? 'செயல்பாட்டில்' : 'Active Users',
                variant: farmersCount > 0 ? 'good' : 'neutral'
              }}
              footerPill={t('registeredActiveAccounts')}
              footerRight={language === 'ta' ? `மொத்த கணக்குகள்: ${users.length}` : `All Accounts: ${users.length}`}
            />
            <DashboardKpiCard
              eyebrow={language === 'ta' ? 'மந்தை நலம்' : 'FLOCK HEALTH'}
              title={t('totalLiveChicks')}
              value={totalChicks.toLocaleString()}
              unitLabel={language === 'ta' ? 'குஞ்சுகள்' : 'LIVE CHICKS'}
              icon={HeartPulse}
              iconImage={chicksBadge}
              theme="emerald"
              ringPercent={totalInitialChicks > 0 ? liveChicksPct : null}
              footerPill={t('acrossActiveBatches')}
              footerRight={totalInitialChicks > 0 ? (language === 'ta' ? `ஆரம்பம்: ${totalInitialChicks.toLocaleString()}` : `Initial: ${totalInitialChicks.toLocaleString()}`) : ''}
            />
            <DashboardKpiCard
              eyebrow={language === 'ta' ? 'விற்பனை & அனுப்புதல்' : 'SALES & DISPATCH'}
              title={t('totalDispatchedWeight')}
              value={`${totalDispatchedKg.toLocaleString()} kg`}
              unitLabel={language === 'ta' ? 'மொத்த எடை' : 'DISPATCHED WEIGHT'}
              icon={Truck}
              theme="sky"
              statusPill={{
                text: language === 'ta' ? `${dispatches.length} வாகனங்கள்` : `${dispatches.length} Vehicles`,
                variant: dispatches.length > 0 ? 'info' : 'neutral'
              }}
              footerPill={t('completedSalesDispatches')}
              footerRight={language === 'ta' ? 'நிகர எடை' : 'Net sales weight'}
            />
            <DashboardKpiCard
              eyebrow={language === 'ta' ? 'மாற்றுத் திறன்' : 'CONVERSION EFFICIENCY'}
              title={language === 'ta' ? 'தீவன மாற்று விகிதம் (FCR)' : 'Feed Conversion Ratio (FCR)'}
              value={activeFCR ? activeFCR : '—'}
              unitLabel="FCR"
              icon={TrendingUp}
              iconImage={fcrBadge}
              theme="indigo"
              statusPill={getRatioBadge(activeFCR)}
              footerPill={activeFCR ? (language === 'ta' ? 'தீவன மாற்று விகிதம்' : 'Live batch FCR calculated') : (language === 'ta' ? 'FCR தரவு இல்லை' : 'No active batch FCR')}
              footerRight={language === 'ta' ? 'நிலையான இலக்கு: ~1.55' : 'Standard target: ~1.55'}
            />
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

      {/* Batch Income, Expense, Price/Kg & Final Earnings Summary */}
      {featuredBatch && featuredFinanceSummary && (
        <BatchFinanceSummaryStrip batch={featuredBatch} summary={featuredFinanceSummary} />
      )}

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Batches Status Table */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <h2 className="text-base font-bold text-slate-900">{t('farmBatchesOverview')}</h2>
            <Link to="/admin/batches" className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-1">
              {t('viewAll')} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 uppercase tracking-wider text-slate-400 font-semibold">
                  <th className="pb-3 px-2">{t('batchNumber')}</th>
                  <th className="pb-3 px-2">{t('date')}</th>
                  <th className="pb-3 px-2">Initial Chicks</th>
                  <th className="pb-3 px-2">Remaining</th>
                  <th className="pb-3 px-2">{t('assignedFarmer')}</th>
                  <th className="pb-3 px-2 text-right">{t('status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {batches.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-6 text-center text-slate-400">No farm batches created yet.</td>
                  </tr>
                ) : (
                  batches.slice(0, 6).map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50">
                      <td className="py-3 px-2 font-bold text-slate-900">{b.batchNumber}</td>
                      <td className="py-3 px-2 text-slate-600">{b.chickArrivalDate}</td>
                      <td className="py-3 px-2 text-slate-600">{b.initialChickCount}</td>
                      <td className="py-3 px-2 font-bold text-emerald-700">{b.remainingChickCount ?? b.initialChickCount}</td>
                      <td className="py-3 px-2 text-slate-700">{b.assignedFarmerName || 'Unassigned'}</td>
                      <td className="py-3 px-2 text-right">
                        <Badge variant={b.status}>{b.status}</Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Audit Log Activity */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              {t('auditLogFeed')}
            </h2>
            <Link to="/admin/audit-logs" className="text-xs font-bold text-emerald-600 hover:underline">
              {t('logs')}
            </Link>
          </div>

          <div className="space-y-4 text-xs">
            {logs.length === 0 ? (
              <p className="text-center text-slate-400 py-4">No audit events recorded.</p>
            ) : (
              logs.slice(0, 5).map((log) => (
                <div key={log.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                  <div className="flex items-center justify-between font-bold text-slate-800">
                    <span>{log.action}</span>
                    <span className="text-[10px] text-slate-400">{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="mt-1 text-slate-600">{log.details}</p>
                  <p className="mt-1 text-[10px] text-slate-400">By: {log.actorName}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
