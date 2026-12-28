import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { Clock, Droplets, Pill, AlertTriangle, CheckCircle2, ArrowUpRight, ArrowDownRight, Plus, RotateCcw } from 'lucide-react';
import { WATER_MOVEMENT_STATUS, MEDICINE_STATUS } from '../../utils/waterStatus';

export const LatestTankActivity = ({
  tankName,
  movementStatus,
  medicineStatus,
  latestActivity,
  isLowWater,
  isFull,
  waterPercentage,
  availableLitres,
  capacity,
  onAddMedicine
}) => {
  const { language } = useLanguage();

  const isFlowing = movementStatus === WATER_MOVEMENT_STATUS.FILLING || movementStatus === WATER_MOVEMENT_STATUS.DRAINING;
  const isMedicineActive = medicineStatus === MEDICINE_STATUS.FILLED;

  return (
    <div className="rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-3.5 min-w-0">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-blue-600" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
            {language === 'ta' ? 'கடைசி நிகழ்வு விவரங்கள்' : 'Latest Tank Activity & Log'}
          </h3>
        </div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          {language === 'ta' ? 'நிகழ்நேர நிலை' : 'Live Status'}
        </span>
      </div>

      {/* Two Balanced, High-Craft Cards: Water Flow & Medicine Operation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-stretch">
        {/* 1. Water Flow Operation */}
        <div className="rounded-2xl bg-gradient-to-br from-white via-blue-50/40 to-cyan-50/20 p-4 border border-blue-200/90 shadow-2xs flex flex-col justify-between space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`flex h-8 w-8 items-center justify-center rounded-xl shrink-0 ${
                isFlowing
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                  : 'bg-blue-100 text-blue-700'
              }`}>
                <Droplets className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-black text-slate-900 block truncate">
                  {language === 'ta' ? 'நீர் இயக்கம்' : 'Water Flow'}
                </span>
                <span className="text-[10px] font-semibold text-slate-500 block truncate">
                  {movementStatus === WATER_MOVEMENT_STATUS.FILLING
                    ? (language === 'ta' ? 'தொட்டி நிரம்புகிறது' : 'Inflow Active')
                    : movementStatus === WATER_MOVEMENT_STATUS.DRAINING
                    ? (language === 'ta' ? 'நீர் வெளியேறுகிறது' : 'Outflow Active')
                    : (language === 'ta' ? 'நிலையான அளவு' : 'Steady Water Level')}
                </span>
              </div>
            </div>

            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border shrink-0 ${
              movementStatus === WATER_MOVEMENT_STATUS.FILLING
                ? 'bg-cyan-100 text-cyan-800 border-cyan-300'
                : movementStatus === WATER_MOVEMENT_STATUS.DRAINING
                ? 'bg-amber-100 text-amber-800 border-amber-300'
                : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}>
              {movementStatus === WATER_MOVEMENT_STATUS.FILLING && <ArrowUpRight className="h-3 w-3" />}
              {movementStatus === WATER_MOVEMENT_STATUS.DRAINING && <ArrowDownRight className="h-3 w-3" />}
              <span>
                {movementStatus === WATER_MOVEMENT_STATUS.FILLING && (language === 'ta' ? 'நிரம்புகிறது' : 'FILLING')}
                {movementStatus === WATER_MOVEMENT_STATUS.DRAINING && (language === 'ta' ? 'குறைகிறது' : 'DRAINING')}
                {movementStatus === WATER_MOVEMENT_STATUS.NOT_CHANGING && (language === 'ta' ? 'நிலையானது' : 'STABLE')}
                {movementStatus === WATER_MOVEMENT_STATUS.UNKNOWN && (language === 'ta' ? 'காத்திருப்பு' : 'STANDBY')}
              </span>
            </span>
          </div>

          {/* Timestamps Row */}
          <div className="grid grid-cols-2 gap-3 bg-white/90 rounded-xl p-2.5 border border-blue-100/90 shadow-2xs">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
                {language === 'ta' ? 'தொடங்கிய நேரம்' : 'When Started'}
              </span>
              <span className="font-mono font-black text-slate-800 text-xs block">
                {latestActivity?.startedAt || '—'}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
                {language === 'ta' ? 'முடிந்த நேரம்' : 'When Ended'}
              </span>
              <span className="font-mono font-black text-slate-800 text-xs block">
                {isFlowing ? (
                  <span className="text-cyan-600 font-bold animate-pulse">
                    {language === 'ta' ? 'செயலில்...' : 'Active...'}
                  </span>
                ) : (
                  latestActivity?.endedAt || '—'
                )}
              </span>
            </div>
          </div>

          {/* Dynamic Footer Line */}
          <div className="pt-2 border-t border-blue-100/80 flex items-center justify-between text-[10px] text-slate-500 font-medium">
            <span>{language === 'ta' ? 'ஓட்ட நிலை:' : 'Flow status:'}</span>
            <span className="font-semibold text-slate-700">
              {isFlowing
                ? (language === 'ta' ? 'நிகழ்நேர ஓட்டம் செயலில் உள்ளது' : 'Flow in progress')
                : (language === 'ta' ? 'சீரான நிலையான மட்டம்' : 'Steady reading')}
            </span>
          </div>
        </div>

        {/* 2. Medicine Operation */}
        <div className="rounded-2xl bg-gradient-to-br from-white via-purple-50/40 to-indigo-50/20 p-4 border border-purple-200/90 shadow-2xs flex flex-col justify-between space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`flex h-8 w-8 items-center justify-center rounded-xl shrink-0 ${
                isMedicineActive
                  ? 'bg-purple-600 text-white shadow-sm shadow-purple-600/30'
                  : 'bg-purple-100 text-purple-700'
              }`}>
                <Pill className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-black text-slate-900 block truncate">
                  {language === 'ta' ? 'மருந்து நிலை' : 'Medicine'}
                </span>
                <span className="text-[10px] font-semibold text-slate-500 block truncate">
                  {isMedicineActive
                    ? (language === 'ta' ? 'நீரில் கலந்தது' : 'Mixed in Supply')
                    : (language === 'ta' ? 'தூய குடிநீர் மட்டுமே' : 'Clean Water Only')}
                </span>
              </div>
            </div>

            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border shrink-0 ${
              isMedicineActive
                ? 'bg-purple-100 text-purple-900 border-purple-300 ring-1 ring-purple-400/30'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}>
              {isMedicineActive
                ? (language === 'ta' ? 'செயலில்' : 'ACTIVE')
                : (language === 'ta' ? 'இல்லை' : 'EMPTY')}
            </span>
          </div>

          {/* Timestamps Row */}
          <div className="grid grid-cols-2 gap-3 bg-white/90 rounded-xl p-2.5 border border-purple-100/90 shadow-2xs">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
                {language === 'ta' ? 'சேர்க்கப்பட்ட நேரம்' : 'When Opened'}
              </span>
              <span className="font-mono font-black text-slate-800 text-xs block">
                {latestActivity?.medicineOpenedAt || '—'}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
                {language === 'ta' ? 'முடிந்த நேரம்' : 'When Ended'}
              </span>
              <span className="font-mono font-black text-slate-800 text-xs block">
                {isMedicineActive ? (
                  <span className="text-purple-600 font-bold animate-pulse">
                    {language === 'ta' ? 'செயலில்...' : 'Active...'}
                  </span>
                ) : (
                  latestActivity?.medicineEndedAt || '—'
                )}
              </span>
            </div>
          </div>

          {/* Quick Dose Action Strip */}
          {onAddMedicine && (
            <div className="pt-2 border-t border-purple-100/80 flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-500 font-medium truncate">
                {isMedicineActive
                  ? (language === 'ta' ? 'மருந்து முடிவு:' : 'Flush dose:')
                  : (language === 'ta' ? 'மருந்து சேர்க்க:' : 'Dose tank:')}
              </span>
              <button
                type="button"
                onClick={onAddMedicine}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs active:scale-95 cursor-pointer shrink-0 ${
                  isMedicineActive
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
                    : 'bg-purple-600 hover:bg-purple-700 text-white shadow-purple-600/20'
                }`}
              >
                {isMedicineActive ? (
                  <>
                    <RotateCcw className="h-3 w-3" />
                    <span>{language === 'ta' ? 'மீட்டமை' : 'Reset Clean'}</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5" />
                    <span>{language === 'ta' ? 'மருந்து சேர்' : 'Add Dose'}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Discreet Single-Line Status Alert Banner (Shown ONLY on Critical Thresholds) */}
      {isLowWater && (
        <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800 border border-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 animate-pulse" />
          <span>
            {language === 'ta'
              ? `குறைந்த நீர் எச்சரிக்கை: ${waterPercentage}% (${availableLitres} L) உள்ளது.`
              : `Low Water Warning: Water is at ${waterPercentage}% (${availableLitres} L). Refill recommended.`}
          </span>
        </div>
      )}

      {isFull && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 border border-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            {language === 'ta'
              ? `தொட்டி முழுவதுமாக நிரம்பியுள்ளது (${capacity} L).`
              : `Tank is full (${capacity} L). Overflow level reached.`}
          </span>
        </div>
      )}
    </div>
  );
};
