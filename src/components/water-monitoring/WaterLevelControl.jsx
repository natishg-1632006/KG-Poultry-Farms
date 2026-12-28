import React from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  Plus,
  Minus,
  Play,
  Pause,
  RotateCcw,
  Sliders,
  ArrowUpCircle,
  ArrowDownCircle,
  Cpu
} from 'lucide-react';

export const WaterLevelControl = ({
  tankName,
  percentage,
  availableLitres,
  capacity,
  simulationMode,
  isSimulating,
  onLevelChange,
  onIncrease,
  onDecrease,
  onSimulateFilling,
  onSimulateDraining,
  onStartAuto,
  onPause,
  onReset
}) => {
  const { language } = useLanguage();

  const presets = [
    { label: '0% (Empty)', value: 0 },
    { label: '20% (Low)', value: 20 },
    { label: '50% (Half)', value: 50 },
    { label: '80% (Optimal)', value: 80 },
    { label: '100% (Full)', value: 100 }
  ];

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4 min-w-0">
      {/* Simulation Header with prominent SIMULATION MODE Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-emerald-600" />
          <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-800">
            {language === 'ta' ? 'நீர் மட்ட உருவகக் கட்டுப்பாடு' : 'Water Level Simulator'}
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs">
          <Cpu className="h-3 w-3 text-amber-700 animate-pulse" />
          <span>SIMULATION MODE</span>
        </span>
      </div>

      {/* Immediate Real-Time Readout */}
      <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200/80">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
            {language === 'ta' ? 'தற்போதைய நீர் மட்டம்' : 'Current Water Level'}
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{percentage}%</span>
            <span className="text-xs font-bold text-emerald-700">
              ({availableLitres} / {capacity} L)
            </span>
          </div>
        </div>

        {/* Quick Stepper Buttons */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onDecrease(5)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:border-slate-300 active:scale-95 transition-all shadow-2xs font-black cursor-pointer"
            title="Decrease 5%"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onIncrease(5)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:border-slate-300 active:scale-95 transition-all shadow-2xs font-black cursor-pointer"
            title="Increase 5%"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Interactive Water Range Slider */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-[11px] font-bold text-slate-500">
          <span>0% (Empty)</span>
          <span className="text-emerald-700 font-extrabold">Adjust Level: {percentage}%</span>
          <span>100% (Overflow)</span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          step="1"
          value={percentage}
          onChange={(e) => onLevelChange(Number(e.target.value))}
          className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
        />
      </div>

      {/* Level Quick Preset Pills */}
      <div className="flex flex-wrap gap-1.5 pt-1">
        {presets.map((preset) => (
          <button
            key={preset.value}
            type="button"
            onClick={() => onLevelChange(preset.value)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
              percentage === preset.value
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Action Controller Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={onSimulateFilling}
          disabled={percentage >= 100}
          className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-all shadow-2xs cursor-pointer ${
            simulationMode === 'filling'
              ? 'bg-cyan-600 text-white ring-2 ring-cyan-400'
              : 'bg-cyan-50 text-cyan-800 border border-cyan-200 hover:bg-cyan-100 disabled:opacity-40'
          }`}
        >
          <ArrowUpCircle className="h-4 w-4" />
          <span>{language === 'ta' ? 'நிரப்புதல்' : 'Fill'}</span>
        </button>

        <button
          type="button"
          onClick={onSimulateDraining}
          disabled={percentage <= 0}
          className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-all shadow-2xs cursor-pointer ${
            simulationMode === 'draining'
              ? 'bg-amber-600 text-white ring-2 ring-amber-400'
              : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 disabled:opacity-40'
          }`}
        >
          <ArrowDownCircle className="h-4 w-4" />
          <span>{language === 'ta' ? 'வடிகட்டு' : 'Drain'}</span>
        </button>

        <button
          type="button"
          onClick={isSimulating ? onPause : onStartAuto}
          className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-all shadow-2xs cursor-pointer ${
            isSimulating
              ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
              : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-600/20'
          }`}
        >
          {isSimulating ? (
            <>
              <Pause className="h-4 w-4" />
              <span>{language === 'ta' ? 'நிறுத்து' : 'Pause'}</span>
            </>
          ) : (
            <>
              <Play className="h-4 w-4" />
              <span>{language === 'ta' ? 'தானியங்கி' : 'Auto Cycle'}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onReset}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-all shadow-2xs cursor-pointer"
          title="Reset Tank to Default"
        >
          <RotateCcw className="h-4 w-4" />
          <span>{language === 'ta' ? 'மீட்டமை' : 'Reset'}</span>
        </button>
      </div>
    </div>
  );
};
