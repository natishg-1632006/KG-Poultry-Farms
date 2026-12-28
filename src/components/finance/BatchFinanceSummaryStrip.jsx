import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { formatINR } from '../../utils/calculations';
import { Wallet, TrendingUp, TrendingDown, Scale, ArrowRight, IndianRupee } from 'lucide-react';

/**
 * Compact Income, Expense, Price/Kg, and Final Net Earnings summary strip
 * designed to sit cleanly beneath the main KPI cards on Farmer & Admin dashboards.
 */
export const BatchFinanceSummaryStrip = ({ batch, summary }) => {
  const { language } = useLanguage();
  if (!batch || !summary) return null;

  const isLoss = summary.netProfit < 0;
  const hasAnyEntry = summary.incomeCount > 0 || summary.expenseCount > 0;
  const linkTo = `/finance?batchId=${encodeURIComponent(batch.id)}`;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white via-white to-slate-50/70 p-4 sm:p-5 shadow-xs">
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-sky-500 to-purple-500" />

      <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/25">
            <Wallet className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xs sm:text-sm font-black tracking-tight text-slate-900 truncate">
              {language === 'ta'
                ? `வரவு, செலவு & நிகர லாபம் • ${batch.batchNumber}`
                : `Batch Income, Expense & Earnings • ${batch.batchNumber}`}
            </h2>
            <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500 truncate">
              {language === 'ta'
                ? 'தொகுதி முடிந்த பிறகும் வரவு, செலவு சேர்க்கலாம்'
                : 'Add or update entries anytime, even after batch completion'}
            </p>
          </div>
        </div>
        <Link
          to={linkTo}
          className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-black text-emerald-700 hover:bg-emerald-100 transition-colors shrink-0"
        >
          <span>{hasAnyEntry ? (language === 'ta' ? 'நிர்வகி' : 'Manage') : (language === 'ta' ? '+ சேர்க்க' : '+ Add')}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {/* Price / Kg */}
        <div className="rounded-xl border border-sky-200/70 bg-gradient-to-b from-sky-50/70 to-white p-3 min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-sky-700">
            <Scale className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{language === 'ta' ? 'கிலோ விலை' : 'Price / Kg'}</span>
          </div>
          <p className="mt-1 text-lg sm:text-xl font-black tracking-tight text-slate-900 leading-tight pb-0.5 truncate">
            {summary.pricePerKg !== null ? `${formatINR(summary.pricePerKg, true)}` : '—'}
          </p>
          <p className="text-[10px] font-semibold text-slate-500 truncate">
            {summary.totalWeightKg > 0
              ? `${summary.totalWeightKg.toLocaleString()} kg ${language === 'ta' ? 'விற்பனை' : 'dispatched'}`
              : language === 'ta' ? 'விற்பனை எடை நிலுவை' : 'Awaiting dispatch kg'}
          </p>
        </div>

        {/* Total Income */}
        <div className="rounded-xl border border-emerald-200/70 bg-gradient-to-b from-emerald-50/70 to-white p-3 min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-700">
            <TrendingUp className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{language === 'ta' ? 'மொத்த வரவு' : 'Total Income'}</span>
          </div>
          <p className="mt-1 text-lg sm:text-xl font-black tracking-tight text-emerald-800 leading-tight pb-0.5 truncate">
            {formatINR(summary.totalIncome)}
          </p>
          <p className="text-[10px] font-semibold text-slate-500 truncate">
            {summary.incomeCount} {language === 'ta' ? 'பதிவுகள்' : (summary.incomeCount === 1 ? 'entry' : 'entries')}
          </p>
        </div>

        {/* Total Expense */}
        <div className="rounded-xl border border-amber-200/70 bg-gradient-to-b from-amber-50/75 to-white p-3 min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-amber-700">
            <TrendingDown className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{language === 'ta' ? 'மொத்த செலவு' : 'Total Expense'}</span>
          </div>
          <p className="mt-1 text-lg sm:text-xl font-black tracking-tight text-amber-900 leading-tight pb-0.5 truncate">
            {formatINR(summary.totalExpense)}
          </p>
          <p className="text-[10px] font-semibold text-slate-500 truncate">
            {summary.expenseCount} {language === 'ta' ? 'பதிவுகள்' : (summary.expenseCount === 1 ? 'entry' : 'entries')}
          </p>
        </div>

        {/* Final Net Profit / Earnings */}
        <div
          className={`rounded-xl border p-3 min-w-0 ${
            isLoss
              ? 'border-rose-300/80 bg-gradient-to-b from-rose-50/85 to-white'
              : 'border-purple-300/80 bg-gradient-to-b from-purple-50/85 to-white'
          }`}
        >
          <div
            className={`flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider ${
              isLoss ? 'text-rose-700' : 'text-purple-700'
            }`}
          >
            <IndianRupee className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {isLoss
                ? language === 'ta' ? 'நிகர இழப்பு' : 'Net Loss'
                : language === 'ta' ? 'இறுதி வருமானம்' : 'Final Earnings'}
            </span>
          </div>
          <p
            className={`mt-1 text-lg sm:text-xl font-black tracking-tight leading-tight pb-0.5 truncate ${
              isLoss ? 'text-rose-700' : 'text-purple-950'
            }`}
          >
            {formatINR(summary.netProfit)}
          </p>
          <p className="text-[10px] font-semibold text-slate-500 truncate">
            {summary.profitPerKg !== null
              ? `${formatINR(summary.profitPerKg, true)} / kg`
              : language === 'ta' ? 'வரவு − செலவு' : 'Income − Expense'}
          </p>
        </div>
      </div>
    </div>
  );
};
